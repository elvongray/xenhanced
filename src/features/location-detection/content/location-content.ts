import {
  MESSAGE_TYPES,
  type LocationDetectionResponse,
} from '../../../core/messaging/messages'
import { sendMessage } from '../../../core/messaging/send-message'
import { debugLog, debugWarn } from '../../../core/utils/debug'
import {
  ensureStylesInjected,
  removeAllLocationBadges,
  renderLoadingBadge,
  renderResultBadge,
} from './badge'
import { extractTweetAuthorHandle, getUserNameContainer } from './handle-extraction'

const TWEET_SELECTOR = 'article[data-testid="tweet"]'
const STATUS_ATTRIBUTE = 'data-xenhanced-location-status'

let mutationObserver: MutationObserver | undefined
let intersectionObserver: IntersectionObserver | undefined

export function initLocationDetectionContent() {
  if (mutationObserver || intersectionObserver) {
    return
  }

  ensureStylesInjected()

  intersectionObserver = new IntersectionObserver(handleIntersections, {
    rootMargin: '600px 0px',
    threshold: 0,
  })

  mutationObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        observeTweetsInNode(node)
      }
    }
  })

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
  })

  observeTweetsInNode(document.body)
  debugLog('location-content', 'Location detection content initialized')
}

export function cleanupLocationDetectionContent() {
  mutationObserver?.disconnect()
  intersectionObserver?.disconnect()
  mutationObserver = undefined
  intersectionObserver = undefined
  removeAllLocationBadges()
  debugLog('location-content', 'Location detection content cleaned up')
}

function observeTweetsInNode(node: Node) {
  if (!(node instanceof Element) || !intersectionObserver) {
    return
  }

  if (node.matches(TWEET_SELECTOR)) {
    observeTweet(node)
  }

  for (const tweet of node.querySelectorAll(TWEET_SELECTOR)) {
    observeTweet(tweet)
  }
}

function observeTweet(tweet: Element) {
  if (tweet.getAttribute(STATUS_ATTRIBUTE)) {
    return
  }

  const handle = extractTweetAuthorHandle(tweet)

  if (!handle) {
    return
  }

  tweet.setAttribute(STATUS_ATTRIBUTE, 'queued')
  intersectionObserver?.observe(tweet)
  debugLog('location-content', 'Queued tweet for viewport processing', {
    handle,
  })
}

function handleIntersections(entries: IntersectionObserverEntry[]) {
  for (const entry of entries) {
    if (!entry.isIntersecting) {
      continue
    }

    intersectionObserver?.unobserve(entry.target)
    void processTweet(entry.target)
  }
}

async function processTweet(tweet: Element, retry = false) {
  const handle = extractTweetAuthorHandle(tweet)
  const container = getUserNameContainer(tweet)

  if (!handle || !container) {
    tweet.setAttribute(STATUS_ATTRIBUTE, 'unavailable')
    return
  }

  tweet.setAttribute(STATUS_ATTRIBUTE, 'loading')
  renderLoadingBadge(container)

  try {
    const response = retry
      ? await sendMessage<LocationDetectionResponse>({
          type: MESSAGE_TYPES.locationRetry,
          payload: {
            handle,
            baseUrl: window.location.href,
          },
        })
      : await sendMessage<LocationDetectionResponse>({
          type: MESSAGE_TYPES.locationDetect,
          payload: {
            handle,
            baseUrl: window.location.href,
          },
        })

    if (!response.ok) {
      throw new Error('Location detection request failed.')
    }

    tweet.setAttribute(STATUS_ATTRIBUTE, response.result.status)
    if (response.result.status === 'unavailable') {
      debugWarn('location-content', 'Location result unavailable', {
        handle,
        reason: response.result.reason,
      })
    }
    renderResultBadge(container, response.result, () => {
      void processTweet(tweet, true)
    })
  } catch (error) {
    debugWarn('location-content', 'Unable to render location badge', {
      handle,
      error,
    })
    tweet.setAttribute(STATUS_ATTRIBUTE, 'unavailable')
    renderResultBadge(
      container,
      {
        status: 'unavailable',
        handle,
        aboutUrl: `/${handle}/about`,
        reason: error instanceof Error ? error.message : 'Unknown error.',
      },
      () => {
        void processTweet(tweet, true)
      },
    )
  }
}
