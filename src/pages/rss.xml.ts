import rss from "@astrojs/rss"
import type { APIContext } from "astro"
import { getCollection } from "astro:content"

import { byDateDesc, formatLong } from "../lib/dates"
import { buildIssueNumbers, parseEdition } from "../lib/edition"

const MAX_ITEMS = 20

export async function GET(context: APIContext) {
  const site = (context.site ?? "https://news.raphael-catarino.fr").toString().replace(/\/$/, "")

  const allEntries = await getCollection("news")
  const numbers = buildIssueNumbers(allEntries.map((entry) => entry.data.date))

  const entries = allEntries
    .sort((a, b) => byDateDesc(a.data.date, b.data.date))
    .slice(0, MAX_ITEMS)

  return rss({
    title: "Le Briefing",
    description:
      "L'édition du matin : France, international, code & informatique, cybersécurité. Chaque information sourcée.",
    site: context.site ?? "https://news.raphael-catarino.fr",
    trailingSlash: true,
    // `@astrojs/rss` n'expose pas d'option `image` ; 144x144 est le maximum de la spec RSS 2.0.
    customData:
      "<language>fr-fr</language>" +
      `<image><url>${site}/icon-144.png</url><title>Le Briefing</title>` +
      `<link>${site}/</link><width>144</width><height>144</height></image>`,
    items: entries.map((entry) => {
      const edition = parseEdition(
        {
          date: entry.data.date,
          title: entry.data.title,
          leadCategory: entry.data.leadCategory,
          tlDr: entry.data.tlDr,
          tags: entry.data.tags,
          body: entry.body ?? "",
        },
        numbers.get(entry.data.date) ?? 1,
      )

      const lien = `${site}/briefing/${edition.date}/`
      const resume =
        edition.briefs.length > 0
          ? edition.briefs.map((b) => (b.rubrique ? `${b.rubrique} — ${b.text}` : b.text)).join(" ")
          : `Édition du ${formatLong(edition.date)}.`

      const corps = entry.rendered?.html?.trim() ?? ""
      const contenu = corps
        ? [
            edition.briefs.length > 0
              ? `<p><strong>En bref</strong></p>\n<ul>${edition.briefs.map((p) => `<li>${p.rubrique ? `<strong>${p.rubrique}</strong> — ` : ""}${p.text}</li>`).join("")}</ul>`
              : "",
            corps,
            `<hr>\n<p><a href="${lien}">Lire l'édition N° ${edition.issueNumber} sur le site</a>${
              edition.tags.length > 0 ? ` · ${edition.tags.join(", ")}` : ""
            }</p>`,
          ]
            .filter(Boolean)
            .join("\n")
        : ""

      return {
        title: `N° ${edition.issueNumber} — ${edition.title}`,
        pubDate: new Date(`${edition.date}T09:00:00+02:00`),
        link: `/briefing/${edition.date}/`,
        description: resume,
        categories: edition.tags,
        ...(contenu ? { content: contenu } : {}),
      }
    }),
  })
}
