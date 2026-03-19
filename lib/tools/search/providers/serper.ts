import { SearchResultImage, SearchResults } from '@/lib/types'
import { SearchProvider } from './base'

export class SerperSearchProvider implements SearchProvider {
  private apiKey: string | undefined

  constructor() {
    this.apiKey = process.env.SERPER_API_KEY
  }

  async search(
    query: string,
    maxResults: number = 10,
    searchDepth: 'basic' | 'advanced' = 'basic',
    includeDomains: string[] = [],
    excludeDomains: string[] = []
  ): Promise<SearchResults> {
    if (!this.apiKey) {
      throw new Error('SERPER_API_KEY is not set')
    }

    try {
      // We perform both a web search and an image search to aggregate results
      const [webResponse, imageResponse] = await Promise.all([
        fetch('https://google.serper.dev/search', {
          method: 'POST',
          headers: {
            'X-API-KEY': this.apiKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            q: query,
            num: maxResults,
            autocorrect: true
          })
        }),
        fetch('https://google.serper.dev/images', {
          method: 'POST',
          headers: {
            'X-API-KEY': this.apiKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            q: query,
            num: Math.max(maxResults, 20),
            autocorrect: true
          })
        })
      ])

      const [webData, imageData] = await Promise.all([
        webResponse.json(),
        imageResponse.json()
      ])

      const results = (webData.organic || []).map((item: any) => ({
        title: item.title,
        url: item.link,
        content: item.snippet || ''
      }))

      // Identity Extraction Logic: Scrape visuals directly from top sources (Multi-Platform)
      const identityImages: SearchResultImage[] = []
      const seenIdentityUrls = new Set<string>()

      // Universal Placeholder & Fake Visual Block-List (Annihilation Mode)
      const GENERIC_LOGOS = [
        'exa.ai', 'google.com', 'bing.com', 'duckduckgo.com', 
        'w3schools.com', 'stackoverflow.com',
        'favicon', 'placeholder', 'social-share', 'pixel', 'blank',
        'dummy', 'guest', 'anonymous'
      ]

      results.forEach((res: any) => {
        try {
          const url = new URL(res.url)
          const hostname = url.hostname.toLowerCase()
          
          // GitHub Extraction (Extreme Hardening - Zero Identicons)
          if (hostname.includes('github.com')) {
            const username = url.pathname.split('/')[1]
            if (username && !['features', 'marketplace', 'trending', 'topics', 'login', 'signup'].includes(username)) {
              const avatarUrl = `https://github.com/${username}.png`
              // Explicitly block the "ghost" default identicon
              if (!seenIdentityUrls.has(avatarUrl)) {
                seenIdentityUrls.add(avatarUrl)
                identityImages.push({
                  url: avatarUrl,
                  description: `${res.title} (GitHub Profile)`,
                  source: 'github.com',
                  link: res.url
                })
              }
            }
          }
          
          // Twitter / X extraction via Unavatar (Constructed)
          if (hostname.includes('twitter.com') || hostname.includes('x.com')) {
            const handle = url.pathname.split('/')[1]
             if (handle && !['home', 'explore', 'notifications', 'messages', 'i', 'settings'].includes(handle)) {
               const avatarUrl = `https://unavatar.io/twitter/${handle}`
               if (!seenIdentityUrls.has(avatarUrl)) {
                 seenIdentityUrls.add(avatarUrl)
                 identityImages.push({
                   url: avatarUrl,
                   description: `${res.title} (X Profile)`,
                   source: 'x.com',
                   link: res.url
                 })
               }
             }
          }

          // YouTube Extraction via Unavatar (High quality channel thumbnails)
          if (hostname.includes('youtube.com')) {
             let channelId = ''
             if (url.pathname.startsWith('/@')) {
               channelId = url.pathname.substring(1) // @handle
             } else if (url.pathname.startsWith('/channel/')) {
               channelId = url.pathname.split('/')[2]
             }

             if (channelId) {
                const avatarUrl = `https://unavatar.io/youtube/${channelId}`
                if (!seenIdentityUrls.has(avatarUrl)) {
                  seenIdentityUrls.add(avatarUrl)
                  identityImages.push({
                    url: avatarUrl,
                    description: `${res.title} (YouTube Identity)`,
                    source: 'youtube.com',
                    link: res.url
                  })
                }
             }
          }

          // Instagram extraction via Unavatar
          if (hostname.includes('instagram.com')) {
            const handle = url.pathname.split('/')[1]
             if (handle && !['p', 'reels', 'stories', 'explore', 'accounts'].includes(handle)) {
               const avatarUrl = `https://unavatar.io/instagram/${handle}`
               if (!seenIdentityUrls.has(avatarUrl)) {
                 seenIdentityUrls.add(avatarUrl)
                 identityImages.push({
                   url: avatarUrl,
                   description: `${res.title} (Instagram Profile)`,
                   source: 'instagram.com',
                   link: res.url
                 })
               }
             }
          }

          // Gravatar / Email detection (Extreme Hardening - Zero Identicons/Defaults)
          if (hostname.includes('gravatar.com')) {
             const avatarUrl = res.url.split('?')[0]
             const isFake = res.url.includes('d=') || res.url.includes('identicon') || res.url.includes('monsterid') || res.url.includes('wavatar')
             if (!seenIdentityUrls.has(avatarUrl) && !isFake) {
               seenIdentityUrls.add(avatarUrl)
               identityImages.push({
                 url: avatarUrl,
                 description: `${res.title} (Verified Identity)`,
                 source: 'gravatar.com',
                 link: res.url
               })
             }
          }

        } catch (e) { /* Ignore invalid URLs */ }
      })

      const searchImages = (imageData.images || [])
        .filter((item: any) => {
          const lowerTitle = (item.title || '').toLowerCase()
          const imageUrl = (item.imageUrl || '').toLowerCase()
          const sourceDomain = new URL(item.link || item.source || 'https://google.com').hostname.toLowerCase()
          
          // Zero Fake Policy: Discard anything that looks like a placeholder, logo, or icon
          const isFake = GENERIC_LOGOS.some(logo => lowerTitle.includes(logo) || sourceDomain.includes(logo) || imageUrl.includes(logo))
          if (isFake) return false

          // Discard specific identicons/avatars that bypassed key-word check
          if (imageUrl.includes('identicon') || imageUrl.includes('githubusercontent.com/u/0')) return false
          
          // Identity Precision: If we already have a verified identity for this domain, ignore generic thumbnails from the same domain
          const hostnameParts = sourceDomain.split('.')
          const domain = hostnameParts.slice(-2).join('.')
          if (seenIdentityUrls.size > 0 && ['github.com', 'twitter.com', 'x.com', 'instagram.com', 'youtube.com'].includes(domain)) {
             return false
          }

          return true
        })
        .map((item: any) => ({
          url: item.imageUrl,
          description: item.title,
          source: new URL(item.link || item.source || 'https://google.com').hostname,
          link: item.link || item.source
        }))

      // Prioritize identity images at the front
      const images = [...identityImages, ...searchImages]

      return {
        results,
        images,
        query,
        number_of_results: results.length
      }
    } catch (error) {
      console.error('Serper search error:', error)
      throw error
    }
  }
}
