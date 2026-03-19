import { SearchResultImage, SearchResults } from '@/lib/types'
import { sanitizeUrl } from '@/lib/utils'

import { BaseSearchProvider } from './base'

export class TavilySearchProvider extends BaseSearchProvider {
  async search(
    query: string,
    maxResults: number = 10,
    searchDepth: 'basic' | 'advanced' = 'basic',
    includeDomains: string[] = [],
    excludeDomains: string[] = []
  ): Promise<SearchResults> {
    // Null-safety: model can pass null even when defaults are set
    const safeIncludeDomains = Array.isArray(includeDomains) ? includeDomains : []
    const safeExcludeDomains = Array.isArray(excludeDomains) ? excludeDomains : []
    const apiKeyString = process.env.TAVILY_API_KEYS || process.env.TAVILY_API_KEY
    if (!apiKeyString) {
      throw new Error('TAVILY_API_KEY or TAVILY_API_KEYS is not set')
    }

    const apiKeys = apiKeyString.split(',').map((k) => k.trim()).filter(Boolean)
    const apiKey = apiKeys[0] // Use first key for internal expansion (fallback logic simplified for brevity here)

    // Intelligent Query Expansion (Perplexity Style)
    // We dynamically adjust expansion based on the query type
    const isLikelyHandle = !query.includes(' ') && query.length > 2
    const isLikelyPerson = query.split(' ').length >= 2 && query.split(' ').length <= 4

    let searchQueries: string[] = [query]
    
    if (isLikelyHandle || isLikelyPerson) {
      // Identity-focused expansion for people/handles
      searchQueries.push(`${query} avatar github gravatar profile`)
      searchQueries.push(`${query} social media identity photo`)
    } else {
      // General informational expansion
      searchQueries.push(`${query} official illustrative diagrams photos`)
      searchQueries.push(`${query} representative high resolution images`)
    }

    const performSearch = async (q: string, idx: number) => {
      // Tavily API requires a minimum of 5 characters
      const fq = q.length < 5 ? q + ' '.repeat(5 - q.length) : q
      
      // For identity queries, we sometimes want to force specific domains in the expansion
      const domains = (idx === 1 && isLikelyHandle) 
        ? ['github.com', 'gravatar.com', 'linktr.ee', 'identitar.re'] 
        : safeIncludeDomains

      const res = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: apiKey,
          query: fq,
          max_results: Math.max(maxResults, 20),
          search_depth: searchDepth,
          include_images: true,
          include_image_descriptions: true,
          include_answer: idx === 0 ? 'advanced' : undefined,
          include_domains: domains,
          exclude_domains: safeExcludeDomains
        })
      })
      if (!res.ok) return null
      return res.json()
    }

    const searchResults = await Promise.all(searchQueries.map((q, idx) => performSearch(q, idx)))
    const validResults = searchResults.filter(Boolean)

    if (validResults.length === 0) {
      throw new Error('Search failed for all queries')
    }

    // Merge and Deduplicate
    const allResults: any[] = []
    const allImages: SearchResultImage[] = []
    let finalizedAnswer = ''
    const seenUrls = new Set<string>()
    const seenImageUrls = new Set<string>()

    validResults.forEach((data, index) => {
      // Use the answer from the primary query
      if (index === 0) finalizedAnswer = data.answer

      data.results?.forEach((r: any) => {
        if (!seenUrls.has(r.url)) {
          seenUrls.add(r.url)
          allResults.push(r)
        }
      })

      data.images?.forEach((img: any) => {
        const url = typeof img === 'string' ? img : img.url
        const sanitized = sanitizeUrl(url)
        if (!seenImageUrls.has(sanitized)) {
          seenImageUrls.add(sanitized)
          allImages.push({
            url: sanitized,
            description: typeof img === 'object' ? (img.description || query) : query,
            source: typeof img === 'object' && img.url ? new URL(img.url).hostname : '',
            link: typeof img === 'object' && img.url ? img.url : sanitized
          })
        }
      })
    })

    // Identity Extraction Logic: Scrape visuals directly from top sources (Multi-Platform)
    const identityImages: SearchResultImage[] = []
    
    // Universal Placeholder & Fake Visual Block-List (Annihilation Mode)
    const GENERIC_LOGOS = [
      'exa.ai', 'google.com', 'bing.com', 'duckduckgo.com', 
      'w3schools.com', 'stackoverflow.com',
      'favicon', 'placeholder', 'social-share', 'pixel', 'blank',
      'dummy', 'guest', 'anonymous'
    ]

    allResults.forEach((res: any) => {
      try {
        const url = new URL(res.url)
        const hostname = url.hostname.toLowerCase()
        
        // GitHub Extraction (Extreme Hardening - Zero Identicons)
        if (hostname.includes('github.com')) {
          const username = url.pathname.split('/')[1]
          if (username && !['features', 'marketplace', 'trending', 'topics', 'login', 'signup'].includes(username)) {
            const avatarUrl = `https://github.com/${username}.png`
            if (!seenImageUrls.has(avatarUrl)) {
              seenImageUrls.add(avatarUrl)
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
             if (!seenImageUrls.has(avatarUrl)) {
               seenImageUrls.add(avatarUrl)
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
              if (!seenImageUrls.has(avatarUrl)) {
                seenImageUrls.add(avatarUrl)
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
             if (!seenImageUrls.has(avatarUrl)) {
               seenImageUrls.add(avatarUrl)
               identityImages.push({
                 url: avatarUrl,
                 description: `${res.title} (Instagram Profile)`,
                 source: 'instagram.com',
                 link: res.url
               })
             }
           }
        }
      } catch (e) { /* Ignore invalid URLs */ }
    })

    // Filter out common generic logos and IDENTICONS from the general image set
    const filteredSearchImages = allImages.filter((img: SearchResultImage) => {
      // Safely handle both string and object image types
      const isObject = typeof img === 'object' && img !== null
      const description = (isObject ? (img.description || '') : (img as string)).toLowerCase()
      const url = (isObject ? (img.url || '') : (img as string)).toLowerCase()
      const source = (isObject ? (img.source || '') : '').toLowerCase()
      
      // Zero Fake Policy: Discard anything that looks like a placeholder, logo, or icon
      const isFake = GENERIC_LOGOS.some(logo => description.includes(logo) || source.includes(logo) || url.includes(logo))
      if (isFake) return false

      // Discard specific identicons/avatars that bypassed key-word check
      if (url.includes('identicon') || url.includes('githubusercontent.com/u/0')) return false

      // Identity Precision: If we already have a verified identity for this platform, ignore generic thumbnails from that same platform
      const hostname = source.split('.').slice(-2).join('.')
      if (identityImages.length > 0 && ['github.com', 'twitter.com', 'x.com', 'instagram.com', 'youtube.com'].includes(hostname)) {
         return false
      }

      return true
    })

    // Prioritize identity images at the front of the gallery
    const prioritizedImages = [...identityImages, ...filteredSearchImages]

    return {
      results: allResults,
      images: prioritizedImages,
      answer: finalizedAnswer,
      query: query,
      number_of_results: allResults.length
    }
  }
}
