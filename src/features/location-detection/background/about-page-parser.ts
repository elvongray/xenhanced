import { debugWarn } from '../../../core/utils/debug'

const LOCATION_LABEL_PATTERNS = [
  /^location$/i,
  /^country$/i,
  /^region$/i,
  /^account location$/i,
]

export function parseLocationFromAboutPage(html: string) {
  const document = new DOMParser().parseFromString(html, 'text/html')
  const parserError = document.querySelector('parsererror')

  if (parserError) {
    throw new Error('Unable to parse about page HTML.')
  }

  // Try stable markup first, then nearby labels, then embedded JSON payloads.
  return (
    findLocationFromKnownAttributes(document) ??
    findLocationNearLabels(document) ??
    findLocationFromJsonPayload(document)
  )
}

function findLocationFromKnownAttributes(document: Document) {
  const candidates = [
    '[data-testid*="location" i]',
    '[aria-label*="location" i]',
    '[aria-label*="country" i]',
  ]

  for (const selector of candidates) {
    const element = document.querySelector(selector)
    const text = cleanText(element?.textContent)

    if (text) {
      return text
    }
  }

  return undefined
}

function findLocationNearLabels(document: Document) {
  const elements = [...document.querySelectorAll('span, div, dt, dd')]

  for (const element of elements) {
    const text = cleanText(element.textContent)

    if (!text || !LOCATION_LABEL_PATTERNS.some((pattern) => pattern.test(text))) {
      continue
    }

    // Some X settings pages render labels and values as adjacent nodes.
    const nextText = cleanText(
      element.nextElementSibling?.textContent ??
        element.parentElement?.nextElementSibling?.textContent,
    )

    if (nextText && nextText !== text) {
      return nextText
    }
  }

  return undefined
}

function findLocationFromJsonPayload(document: Document) {
  const scripts = [...document.querySelectorAll('script')]

  for (const script of scripts) {
    const text = script.textContent

    if (!text || !text.includes('location')) {
      continue
    }

    // Fallback for server-rendered state when visible selectors change.
    const match = text.match(
      /"(?:location|detected_location|country|region)"\s*:\s*"([^"]+)"/i,
    )
    const locationText = cleanText(match?.[1])

    if (locationText) {
      return decodeJsonString(locationText)
    }
  }

  debugWarn('location-parser', 'No location selector matched about page HTML')
  return undefined
}

function cleanText(value: string | null | undefined) {
  const text = value?.replace(/\s+/g, ' ').trim()
  return text && text.length > 0 ? text : undefined
}

function decodeJsonString(value: string) {
  try {
    return JSON.parse(`"${value}"`) as string
  } catch {
    return value
  }
}
