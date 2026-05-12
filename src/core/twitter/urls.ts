const SUPPORTED_HOSTS = new Set(['x.com', 'twitter.com'])

export function getAboutPageUrl(handle: string, baseUrl?: string) {
  const origin = getTwitterOrigin(baseUrl)
  return `${origin}/${handle}/about`
}

function getTwitterOrigin(baseUrl?: string) {
  if (!baseUrl) {
    return 'https://x.com'
  }

  const url = new URL(baseUrl)

  if (!SUPPORTED_HOSTS.has(url.hostname)) {
    return 'https://x.com'
  }

  return url.origin
}
