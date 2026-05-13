const IGNORED_ROUTES = new Set([
  'home',
  'explore',
  'settings',
  'i',
  'search',
  'status',
])

export function extractTweetAuthorHandle(tweet: Element) {
  const userNameContainer = tweet.querySelector('div[data-testid="User-Name"]')

  if (!userNameContainer) {
    return undefined
  }

  const links = [...userNameContainer.querySelectorAll<HTMLAnchorElement>('a')]

  for (const link of links) {
    const handle = getHandleFromProfileLink(link)

    if (handle) {
      return handle
    }
  }

  return undefined
}

export function getUserNameContainer(tweet: Element) {
  return tweet.querySelector('div[data-testid="User-Name"]')
}

function getHandleFromProfileLink(link: HTMLAnchorElement) {
  const href = link.getAttribute('href')

  if (!href) {
    return undefined
  }

  const path = href.startsWith('http')
    ? new URL(href).pathname
    : new URL(href, window.location.origin).pathname
  const [firstSegment, secondSegment] = path.split('/').filter(Boolean)

  if (
    !firstSegment ||
    secondSegment === 'status' ||
    IGNORED_ROUTES.has(firstSegment)
  ) {
    return undefined
  }

  return firstSegment
}
