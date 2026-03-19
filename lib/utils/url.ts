/**
 * Checks if a URL should be proxied (e.g., social media images with hotlinking protection)
 * @param url - The image URL to check
 * @returns The proxied URL if applicable, otherwise the original URL
 */
export function getProxiedImageUrl(url: string | undefined): string {
  if (!url) return ''

  const proxyDomains = [
    'media.licdn.com',
    'fbcdn.net',
    'scontent',
    'twimg.com',
    'instagram.com',
    'pinterest.com',
    'pinimg.com'
  ]

  try {
    const urlObj = new URL(url)
    const shouldProxy = proxyDomains.some(domain =>
      urlObj.hostname.includes(domain)
    )

    if (shouldProxy) {
      return `/api/image-proxy?url=${encodeURIComponent(url)}`
    }
  } catch (e) {
    // Ignore invalid URLs
  }

  return url
}
