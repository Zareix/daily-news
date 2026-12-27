import { glob } from "astro/loaders"
import { z } from "astro/zod"
import { defineCollection } from "astro:content"

const newsCollection = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/news" }),
  schema: z.object({
    // Le parseur YAML convertit une date non quotée en Date ; on normalise toujours en YYYY-MM-DD.
    date: z
      .union([z.string(), z.date()])
      .transform((value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value))
      .refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value), {
        message: "date attendue au format YYYY-MM-DD",
      }),
    title: z.string().optional(),
    leadCategory: z.string().optional(),
    tlDr: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
  }),
})

export const collections = {
  news: newsCollection,
}
