import { formatLong, readingTime } from "./dates"

export type SectionKind = "france" | "international" | "tech" | "cyber" | "other"

export interface SourceLink {
  label: string
  url: string
}

export interface ArticleImage {
  url: string
  alt: string
}

export interface Article {
  id: string
  title: string
  category?: string
  image?: ArticleImage
  lead?: string
  paragraphs: string[]
  sources: SourceLink[]
}

export interface Section {
  id: string
  kind: SectionKind
  title: string
  shortTitle: string
  articles: Article[]
}

export interface ActionItem {
  title?: string
  text: string
}

export interface BriefPoint {
  rubrique?: string
  text: string
}

export interface EditionInput {
  date: string
  title?: string
  leadCategory?: string
  tlDr?: string[]
  tags?: string[]
  body: string
}

export interface Edition {
  date: string
  issueNumber: number
  title: string
  tags: string[]
  briefs: BriefPoint[]
  lead?: Article
  sections: Section[]
  actions: ActionItem[]
  readingMinutes: number
}

const EMOJI_RE =
  /\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F|\u200D|\u20E3|[\u{E0020}-\u{E007F}]/gu

const IMAGE_LINE_RE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)$/
const SOURCE_LINE_RE = /^[-*]\s+\*\*Sources?\s*:?\*\*\s*:?\s*(.+)$/i
const LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g

export function stripEmojis(text: string): string {
  return text
    .replace(EMOJI_RE, "")
    .replace(/^\s*[▸▪•]+\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim()
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function isSafeUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || url.startsWith("/")
}

export function renderInlineHtml(raw: string): string {
  const clean = stripEmojis(raw)
  const escaped = escapeHtml(clean)
  return escaped
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-medium text-ink">$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label: string, url: string) => {
      const safeUrl = url.replace(/&amp;/g, "&")
      return `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="underline decoration-ink/30 underline-offset-3 hover:decoration-accent hover:text-accent transition-colors">${label}</a>`
    })
}

function detectEmojiRubrique(raw: string): string | undefined {
  if (/^\s*🇫🇷/.test(raw)) return "France"
  if (/^\s*🌍/.test(raw)) return "International"
  if (/^\s*💻/.test(raw)) return "Tech"
  if (/^\s*🔒/.test(raw)) return "Cyber"
  if (/^\s*🚨/.test(raw)) return "Alerte"
  return undefined
}

export function parseBriefPoint(raw: string): BriefPoint {
  const emojiRubrique = detectEmojiRubrique(raw)
  const cleaned = stripEmojis(raw)
  const prefixMatch = cleaned.match(
    /^(France|International|Monde|Code & informatique|Code & tech|Tech|Cybersécurité|Cyber|À appliquer|Alerte)\s*[—–:]\s*(.+)$/i,
  )
  if (prefixMatch) {
    const label = normalizeRubriqueLabel(prefixMatch[1]!)
    return { rubrique: label, text: prefixMatch[2]!.trim() }
  }
  return {
    ...(emojiRubrique ? { rubrique: emojiRubrique } : {}),
    text: cleaned,
  }
}

function normalizeRubriqueLabel(raw: string): string {
  const key = slugify(raw)
  if (key === "france") return "France"
  if (key === "international" || key === "monde") return "International"
  if (key.includes("code") || key.includes("tech") || key.includes("informatique")) return "Tech"
  if (key.includes("cyber") || key.includes("securite")) return "Cyber"
  if (key.includes("appliquer") || key.includes("alerte")) return "Alerte"
  return raw.trim()
}

function classifySection(heading: string): {
  isLead: boolean
  isActions: boolean
  id: string
  kind: SectionKind
  title: string
  shortTitle: string
} {
  const clean = stripEmojis(heading)
  const key = slugify(clean)

  if (key === "a-la-une" || key === "la-une" || key === "une") {
    return {
      isLead: true,
      isActions: false,
      id: "a-la-une",
      kind: "other",
      title: "À la Une",
      shortTitle: "À la Une",
    }
  }
  if (key.includes("appliquer") || key.includes("action")) {
    return {
      isLead: false,
      isActions: true,
      id: "a-appliquer",
      kind: "other",
      title: "À appliquer sans attendre",
      shortTitle: "À appliquer",
    }
  }
  if (key === "france") {
    return {
      isLead: false,
      isActions: false,
      id: "france",
      kind: "france",
      title: "France",
      shortTitle: "France",
    }
  }
  if (key === "international" || key === "monde") {
    return {
      isLead: false,
      isActions: false,
      id: "international",
      kind: "international",
      title: "International",
      shortTitle: "International",
    }
  }
  if (key.includes("code") || key.includes("informatique") || key.includes("tech")) {
    return {
      isLead: false,
      isActions: false,
      id: "code-informatique",
      kind: "tech",
      title: "Code & informatique",
      shortTitle: "Tech",
    }
  }
  if (key.includes("cyber") || key.includes("securite") || key.includes("fuites")) {
    return {
      isLead: false,
      isActions: false,
      id: "cybersecurite",
      kind: "cyber",
      title: "Cybersécurité & fuites de données",
      shortTitle: "Cybersécurité",
    }
  }

  return {
    isLead: false,
    isActions: false,
    id: key || "rubrique",
    kind: "other",
    title: clean,
    shortTitle: clean,
  }
}

function parseSources(line: string): SourceLink[] {
  const seenUrls = new Set<string>()
  const labelCounts = new Map<string, number>()
  const raw: SourceLink[] = []

  for (const match of line.matchAll(LINK_RE)) {
    const label = stripEmojis(match[1]!)
    const url = match[2]!.trim()
    if (!label || !isSafeUrl(url) || seenUrls.has(url)) continue
    seenUrls.add(url)
    labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1)
    raw.push({ label, url })
  }

  const labelIndex = new Map<string, number>()
  return raw.map((item) => {
    const total = labelCounts.get(item.label) ?? 1
    if (total === 1) return item
    const next = (labelIndex.get(item.label) ?? 0) + 1
    labelIndex.set(item.label, next)
    return { ...item, label: next === 1 ? item.label : `${item.label} (${next})` }
  })
}

function parseArticleBlock(
  rawHeading: string,
  bodyBlock: string,
  sectionId: string,
  index: number,
  isLeadSection: boolean,
  leadCategory?: string,
): Article {
  const title = stripEmojis(rawHeading)
  const lines = bodyBlock.split(/\r?\n/)
  let image: ArticleImage | undefined
  const sources: SourceLink[] = []
  const paragraphBuffers: string[] = []
  let current: string[] = []

  const flush = () => {
    if (current.length > 0) {
      const joined = stripEmojis(current.join(" ").trim())
      if (joined) paragraphBuffers.push(joined)
      current = []
    }
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flush()
      continue
    }

    const imgMatch = line.match(IMAGE_LINE_RE)
    if (imgMatch && !image && isSafeUrl(imgMatch[2]!)) {
      flush()
      image = {
        alt: stripEmojis(imgMatch[1]!) || title,
        url: imgMatch[2]!.trim(),
      }
      continue
    }

    const sourceMatch = line.match(SOURCE_LINE_RE)
    if (sourceMatch) {
      flush()
      sources.push(...parseSources(sourceMatch[1]!))
      continue
    }

    current.push(line)
  }
  flush()

  let lead: string | undefined
  let paragraphs = paragraphBuffers
  if (isLeadSection && paragraphBuffers.length > 1) {
    lead = paragraphBuffers[0]
    paragraphs = paragraphBuffers.slice(1)
  }

  return {
    id: `${sectionId}-${slugify(title) || index}`,
    title,
    ...(isLeadSection && leadCategory ? { category: leadCategory } : {}),
    ...(image ? { image } : {}),
    ...(lead ? { lead } : {}),
    paragraphs,
    sources,
  }
}

function parseActions(block: string): ActionItem[] {
  const items: ActionItem[] = []
  for (const rawLine of block.split(/\r?\n/)) {
    const match = rawLine.trim().match(/^(?:\d+[.)]|[-*])\s+(.+)$/)
    if (!match) continue
    const content = stripEmojis(match[1]!)
    if (!content) continue
    const boldLead = content.match(/^\*\*([^*]+)\*\*\s*[:—–-]\s*(.+)$/)
    if (boldLead) {
      items.push({ title: boldLead[1]!.trim(), text: boldLead[2]!.trim() })
    } else {
      items.push({ text: content })
    }
  }
  return items
}

export function parseEdition(input: EditionInput, issueNumber: number): Edition {
  const body = input.body.replace(/^\s*# [^\n]+\n+/, "").trim()
  const sectionChunks = body.split(/^##\s+/m).slice(1)

  let lead: Article | undefined
  const sections: Section[] = []
  const actions: ActionItem[] = []

  for (const chunk of sectionChunks) {
    const newlineIdx = chunk.indexOf("\n")
    const headingLine = (newlineIdx === -1 ? chunk : chunk.slice(0, newlineIdx)).trim()
    const sectionBody = newlineIdx === -1 ? "" : chunk.slice(newlineIdx + 1)
    const meta = classifySection(headingLine)

    if (meta.isActions) {
      actions.push(...parseActions(sectionBody))
      continue
    }

    const articleChunks = sectionBody.split(/^###\s+/m).slice(1)
    const articles = articleChunks
      .map((articleChunk, idx) => {
        const idxNl = articleChunk.indexOf("\n")
        const rawTitle = (idxNl === -1 ? articleChunk : articleChunk.slice(0, idxNl)).trim()
        const rawBody = idxNl === -1 ? "" : articleChunk.slice(idxNl + 1)
        return parseArticleBlock(rawTitle, rawBody, meta.id, idx, meta.isLead, input.leadCategory)
      })
      .filter((article) => article.title.length > 0)

    if (meta.isLead) {
      if (articles[0]) {
        lead = articles[0]
      }
      continue
    }

    if (articles.length > 0) {
      sections.push({
        id: meta.id,
        kind: meta.kind,
        title: meta.title,
        shortTitle: meta.shortTitle,
        articles,
      })
    }
  }

  // Rétro-compatibilité : pour les archives sans `## À la Une`, on promeut le 1er sujet.
  if (!lead && sections.length > 0 && sections[0]!.articles.length > 0) {
    const firstSection = sections[0]!
    const [promoted, ...rest] = firstSection.articles
    lead = { ...promoted!, category: input.leadCategory ?? firstSection.shortTitle }
    firstSection.articles = rest
  }

  const cleanSections = sections.filter((section) => section.articles.length > 0)
  const briefs = (input.tlDr ?? []).map(parseBriefPoint).filter((b) => b.text.length > 0)

  const rawTitle = input.title ? stripEmojis(input.title) : ""
  const isGenericTitle = /^briefing du /i.test(rawTitle)
  const title =
    rawTitle && !isGenericTitle ? rawTitle : (lead?.title ?? `Édition du ${formatLong(input.date)}`)

  return {
    date: input.date,
    issueNumber,
    title,
    tags: input.tags ?? [],
    briefs,
    ...(lead ? { lead } : {}),
    sections: cleanSections,
    actions,
    readingMinutes: readingTime(input.body),
  }
}

export function buildIssueNumbers(dates: string[]): Map<string, number> {
  const sorted = [...dates].sort((a, b) => a.localeCompare(b))
  const map = new Map<string, number>()
  sorted.forEach((date, idx) => {
    map.set(date, idx + 1)
  })
  return map
}
