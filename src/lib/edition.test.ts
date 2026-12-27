import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { describe, test } from "node:test"
import { fileURLToPath } from "node:url"

import { buildIssueNumbers, parseEdition, renderInlineHtml, stripEmojis } from "./edition"

const EMOJI_CHECK = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u
const HERE = path.dirname(fileURLToPath(import.meta.url))

function splitFrontmatter(raw: string): {
  date: string
  title?: string
  leadCategory?: string
  tlDr: string[]
  tags: string[]
  body: string
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) throw new Error("frontmatter manquant")
  const fm = match[1]!
  const body = match[2]!

  let date = ""
  let title: string | undefined
  let leadCategory: string | undefined
  const tlDr: string[] = []
  const tags: string[] = []

  const lines = fm.split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const scalar = lines[i]!.match(/^([A-Za-z][\w-]*):\s*(.*)$/)
    if (!scalar) continue
    const [, key, val] = scalar
    const clean = val!.trim().replace(/^["']|["']$/g, "")
    if (key === "date") date = clean
    else if (key === "title") title = clean
    else if (key === "leadCategory") leadCategory = clean
    else if (key === "tlDr" || key === "tags") {
      for (let j = i + 1; j < lines.length; j += 1) {
        const item = lines[j]!.match(/^\s*-\s+(.*)$/)
        if (!item) break
        const value = item[1]!.trim().replace(/^["']|["']$/g, "")
        if (key === "tlDr") tlDr.push(value)
        else tags.push(value)
        i = j
      }
    }
  }

  return { date, title, leadCategory, tlDr, tags, body }
}

describe("edition parser", () => {
  test("parse le nouveau format enrichi avec À la Une et vignettes", () => {
    const edition = parseEdition(
      {
        date: "2026-12-28",
        title: "Le BHV baisse le rideau après 170 ans",
        leadCategory: "France",
        tlDr: [
          "France — Le BHV ferme définitivement rue de Rivoli.",
          "Cybersécurité — Adminer corrige une RCE pré-auth critique.",
        ],
        tags: ["politique", "cybersecurite"],
        body: `
## À la Une

### Le BHV baisse le rideau après 170 ans rue de Rivoli

![Façade du BHV rue de Rivoli](https://cdn.example.fr/bhv.jpg)

Le grand magasin parisien ferme définitivement faute de repreneur retenu.

Les riverains décrivent la fin d'une institution du quartier.

- **Sources** : [Le Figaro](https://www.lefigaro.fr/test) · [Le Monde](https://www.lemonde.fr/test)

## France

### Un second sujet France

Deux phrases factuelles.

- **Source** : [franceinfo](https://www.franceinfo.fr/test)

## À appliquer sans attendre

1. **Adminer** : passer en 6.3.4 immédiatement.
`,
      },
      92,
    )

    assert.equal(edition.issueNumber, 92)
    assert.equal(edition.title, "Le BHV baisse le rideau après 170 ans")
    assert.equal(edition.lead?.category, "France")
    assert.equal(edition.lead?.image?.url, "https://cdn.example.fr/bhv.jpg")
    assert.match(edition.lead?.lead ?? "", /ferme définitivement/)
    assert.equal(edition.lead?.paragraphs.length, 1)
    assert.equal(edition.lead?.sources.length, 2)
    assert.deepEqual(edition.briefs[0], {
      rubrique: "France",
      text: "Le BHV ferme définitivement rue de Rivoli.",
    })
    assert.deepEqual(edition.actions[0], {
      title: "Adminer",
      text: "passer en 6.3.4 immédiatement.",
    })
  })

  test("échappe le HTML dangereux dans renderInlineHtml", () => {
    const html = renderInlineHtml("Test <script>alert(1)</script> et **gras** et `code`")
    assert.equal(html.includes("<script>"), false)
    assert.equal(html.includes("&lt;script&gt;"), true)
    assert.equal(html.includes("<strong"), true)
    assert.equal(html.includes("<code"), true)
  })

  test("parse proprement l'ensemble des briefings réels du dépôt sans emoji résiduel", () => {
    const dir = path.resolve(HERE, "../content/news")
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .sort()
    assert.ok(files.length >= 90)

    const dates = files.map((f) => f.replace(/\.md$/, ""))
    const numbers = buildIssueNumbers(dates)

    for (const file of files) {
      const raw = fs.readFileSync(path.join(dir, file), "utf8")
      const parsed = splitFrontmatter(raw)
      const edition = parseEdition(parsed, numbers.get(parsed.date) ?? 1)

      assert.ok(edition.lead, `lead absent dans ${file}`)
      assert.ok(edition.sections.length >= 3, `sections insuffisantes dans ${file}`)
      assert.equal(EMOJI_CHECK.test(edition.title), false, `emoji dans title de ${file}`)
      assert.equal(EMOJI_CHECK.test(edition.lead.title), false, `emoji dans lead de ${file}`)
      for (const brief of edition.briefs) {
        assert.equal(EMOJI_CHECK.test(brief.text), false, `emoji dans brief de ${file}`)
      }
      for (const section of edition.sections) {
        assert.equal(EMOJI_CHECK.test(section.title), false, `emoji dans section de ${file}`)
        for (const article of section.articles) {
          assert.equal(EMOJI_CHECK.test(article.title), false, `emoji dans article de ${file}`)
          assert.ok(article.paragraphs.length > 0, `article vide dans ${file}: ${article.title}`)
        }
      }
    }
  })

  test("préserve les chiffres et les versions dans stripEmojis", () => {
    assert.equal(
      stripEmojis("🚨 Adminer 6.3.4 — CVE-2026-50656 (170 ans)"),
      "Adminer 6.3.4 — CVE-2026-50656 (170 ans)",
    )
  })
})
