const PARIS = "Europe/Paris"

const longFormatter = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: PARIS,
})

const shortFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: PARIS,
})

const monthFormatter = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
  timeZone: PARIS,
})

const dayShortFormatter = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: PARIS,
})

function toDate(isoDay: string): Date {
  // Midi UTC évite tout décalage d'un jour quel que soit le fuseau de la machine de build.
  return new Date(`${isoDay}T12:00:00Z`)
}

export function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}

export function formatLong(isoDay: string): string {
  return longFormatter.format(toDate(isoDay))
}

export function formatMasthead(isoDay: string): string {
  return capitalize(formatLong(isoDay))
}

export function formatShort(isoDay: string): string {
  return shortFormatter.format(toDate(isoDay))
}

export function formatDayShort(isoDay: string): string {
  return capitalize(dayShortFormatter.format(toDate(isoDay)))
}

export function formatMonth(isoDay: string): string {
  return capitalize(monthFormatter.format(toDate(isoDay)))
}

export function monthKey(isoDay: string): string {
  return isoDay.slice(0, 7)
}

export function byDateDesc(a: string, b: string): number {
  return b.localeCompare(a)
}

export function byDateAsc(a: string, b: string): number {
  return a.localeCompare(b)
}

export function readingTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/u).filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}
