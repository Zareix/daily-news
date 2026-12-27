import { getCollection, type CollectionEntry } from "astro:content"

import { byDateDesc } from "./dates"
import { buildIssueNumbers, parseEdition, type Edition } from "./edition"

export async function getAllEditions(): Promise<Edition[]> {
  const entries = await getCollection("news")
  const numbers = buildIssueNumbers(entries.map((entry) => entry.data.date))

  return entries
    .map((entry) => toEdition(entry, numbers.get(entry.data.date) ?? 1))
    .sort((a, b) => byDateDesc(a.date, b.date))
}

function toEdition(entry: CollectionEntry<"news">, issueNumber: number): Edition {
  return parseEdition(
    {
      date: entry.data.date,
      title: entry.data.title,
      leadCategory: entry.data.leadCategory,
      tlDr: entry.data.tlDr,
      tags: entry.data.tags,
      body: entry.body ?? "",
    },
    issueNumber,
  )
}
