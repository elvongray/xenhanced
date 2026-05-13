import type { LocationDetectionResult } from '../shared/types'
import { formatLocationText } from './country-flags'

const BADGE_CLASS = 'xenhanced-location-badge'
const BADGE_SELECTOR = `.${BADGE_CLASS}`

export function ensureStylesInjected() {
  if (document.getElementById('xenhanced-location-styles')) {
    return
  }

  const style = document.createElement('style')
  style.id = 'xenhanced-location-styles'
  style.textContent = `
    .xenhanced-location-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      max-width: 180px;
      margin-left: 4px;
      padding: 1px 7px;
      border: 1px solid rgb(207, 217, 222);
      border-radius: 9999px;
      color: rgb(83, 100, 113);
      background: transparent;
      font: inherit;
      font-size: 13px;
      line-height: 18px;
      text-decoration: none;
      vertical-align: baseline;
      white-space: nowrap;
    }

    .xenhanced-location-badge:hover {
      background: rgba(15, 20, 25, 0.06);
      text-decoration: none;
    }

    .xenhanced-location-badge--loading {
      opacity: 0.72;
    }

    .xenhanced-location-badge--error {
      color: rgb(244, 33, 46);
      border-color: rgba(244, 33, 46, 0.35);
    }

    .xenhanced-location-badge__retry {
      border: 0;
      padding: 0 0 0 2px;
      color: inherit;
      background: transparent;
      font: inherit;
      cursor: pointer;
    }

    @media (prefers-color-scheme: dark) {
      .xenhanced-location-badge {
        border-color: rgb(47, 51, 54);
        color: rgb(113, 118, 123);
      }

      .xenhanced-location-badge:hover {
        background: rgba(239, 243, 244, 0.1);
      }
    }
  `
  document.documentElement.append(style)
}

export function removeAllLocationBadges() {
  for (const badge of document.querySelectorAll(BADGE_SELECTOR)) {
    badge.remove()
  }

  for (const tweet of document.querySelectorAll('[data-xenhanced-location-status]')) {
    tweet.removeAttribute('data-xenhanced-location-status')
  }
}

export function renderLoadingBadge(container: Element) {
  const badge = getOrCreateBadge(container, 'span')
  badge.className = `${BADGE_CLASS} ${BADGE_CLASS}--loading`
  badge.textContent = getMessage('detectingLocation', 'Detecting location...')
}

export function renderResultBadge(
  container: Element,
  result: LocationDetectionResult,
  onRetry: () => void,
) {
  const previousBadge = container.querySelector(BADGE_SELECTOR)

  if (previousBadge) {
    previousBadge.remove()
  }

  if (result.status === 'success') {
    const badge = document.createElement('a')
    badge.className = BADGE_CLASS
    badge.href = result.aboutUrl
    badge.textContent = formatLocationText(result.locationText)
    container.append(badge)
    return
  }

  const badge = document.createElement('span')
  badge.className = `${BADGE_CLASS} ${BADGE_CLASS}--error`
  badge.textContent =
    result.status === 'not_found'
      ? getMessage('unableToDetectLocation', 'Unable to detect location')
      : getMessage('locationUnavailable', 'Location unavailable')

  if (result.status === 'not_found') {
    const retryButton = document.createElement('button')
    retryButton.className = `${BADGE_CLASS}__retry`
    retryButton.type = 'button'
    retryButton.textContent = '↻'
    retryButton.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      onRetry()
    })
    badge.append(retryButton)
  }

  container.append(badge)
}

function getOrCreateBadge(container: Element, tagName: 'span') {
  const existingBadge = container.querySelector(BADGE_SELECTOR)

  if (existingBadge instanceof HTMLElement) {
    return existingBadge
  }

  const badge = document.createElement(tagName)
  container.append(badge)
  return badge
}

function getMessage(key: string, fallback: string) {
  return chrome.runtime.getMessage(key) || fallback
}
