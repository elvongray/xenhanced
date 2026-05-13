import { debugWarn } from '../../../core/utils/debug'

const LOCATION_JSON_KEYS = [
  'location',
  'detected_location',
  'detectedLocation',
  'country',
  'region',
]

const LOCATION_LABEL_PATTERN =
  /(?:location|country|region|account location)<\/[^>]+>\s*<[^>]+[^>]*>([^<]+)/i

export function parseLocationFromAboutPage(html: string) {
  // MV3 background service workers do not expose DOMParser, so this parser
  // stays text-based and focuses on likely server-rendered fields.
  return (
    findLocationFromJsonPayload(html) ??
    findLocationFromLabeledMarkup(html) ??
    findLocationFromKnownAttributes(html)
  )
}

function findLocationFromJsonPayload(html: string) {
  for (const key of LOCATION_JSON_KEYS) {
    const match = html.match(
      new RegExp(`"${escapeRegExp(key)}"\\s*:\\s*"((?:\\\\.|[^"])*)"`, 'i'),
    )
    const locationText = cleanText(decodeJsonString(match?.[1]))

    if (locationText && !looksLikeUrlOrPath(locationText)) {
      return locationText
    }
  }

  return undefined
}

function findLocationFromLabeledMarkup(html: string) {
  const match = stripAttributes(html).match(LOCATION_LABEL_PATTERN)
  return cleanText(decodeHtml(match?.[1]))
}

function findLocationFromKnownAttributes(html: string) {
  const attributePattern =
    /<(?:span|div)[^>]+(?:data-testid|aria-label)=["'][^"']*(?:location|country)[^"']*["'][^>]*>([\s\S]*?)<\/(?:span|div)>/i
  const match = html.match(attributePattern)
  return cleanText(decodeHtml(stripTags(match?.[1])))
}

function cleanText(value: string | null | undefined) {
  const text = value?.replace(/\s+/g, ' ').trim()

  if (!text || text.length === 0) {
    debugWarn('location-parser', 'No location selector matched about page HTML')
    return undefined
  }

  return text
}

function stripAttributes(value: string) {
  return value.replace(/<([a-z0-9-]+)\s+[^>]*>/gi, '<$1>')
}

function stripTags(value: string | null | undefined) {
  return value?.replace(/<[^>]+>/g, ' ')
}

function decodeJsonString(value: string | null | undefined) {
  if (!value) {
    return undefined
  }

  try {
    return JSON.parse(`"${value}"`) as string
  } catch {
    return value
  }
}

function decodeHtml(value: string | null | undefined) {
  return value
    ?.replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function looksLikeUrlOrPath(value: string) {
  return /^(?:https?:\/\/|\/)/i.test(value)
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
