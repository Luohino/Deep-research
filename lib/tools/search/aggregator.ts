import { SearchResultImage, SearchResults } from '@/lib/types'

export class SearchAggregator {
  static merge(allResults: SearchResults[]): SearchResults {
    if (allResults.length === 0) {
      return { results: [], images: [], query: '', number_of_results: 0 }
    }

    const mergedResults: any[] = []
    const mergedImages: SearchResultImage[] = []
    const seenUrls = new Set<string>()
    const seenImageIdentifiers = new Set<string>()
    let finalizedAnswer = ''

    allResults.forEach((res) => {
      // Prioritize the answer from the first successful provider
      if (!finalizedAnswer && res.answer) {
        finalizedAnswer = res.answer
      }

      // Merge Web Results
      res.results?.forEach(item => {
        const url = item.url.toLowerCase().trim()
        if (!seenUrls.has(url)) {
          seenUrls.add(url)
          mergedResults.push(item)
        }
      })

      // Merge Images with Canonical Identity Normalization
      res.images?.forEach(img => {
        try {
          const isObject = typeof img === 'object' && img !== null
          const rawUrl = (isObject ? img.url : img).toLowerCase().trim()
          
          // Generate a canonical "Identity Key" for aggressive deduplication
          let identifier = rawUrl
          if (rawUrl.includes('github.com') || rawUrl.includes('githubusercontent.com')) {
             const parts = rawUrl.split('/')
             // Match github.com/username.png or avatars.githubusercontent.com/u/ID
             const username = parts[parts.length - 1].split('.')[0].split('?')[0]
             identifier = `identity:github:${username}`
          } else if (rawUrl.includes('twitter.com') || rawUrl.includes('x.com') || rawUrl.includes('unavatar.io/twitter')) {
             const handle = rawUrl.split('/').pop()?.split('?')[0]
             identifier = `identity:twitter:${handle}`
          } else if (rawUrl.includes('unavatar.io/youtube')) {
             const handle = rawUrl.split('/').pop()?.split('?')[0]
             identifier = `identity:youtube:${handle}`
          } else if (rawUrl.includes('gravatar.com')) {
             const hash = rawUrl.split('/').pop()?.split('?')[0]
             identifier = `identity:gravatar:${hash}`
          }

          if (!seenImageIdentifiers.has(identifier)) {
            seenImageIdentifiers.add(identifier)
            mergedImages.push(img)
          }
        } catch (e) {
          // Fallback if URL parsing complex
          mergedImages.push(img)
        }
      })
    })

    return {
      results: mergedResults,
      images: mergedImages,
      answer: finalizedAnswer,
      query: allResults[0].query,
      number_of_results: mergedResults.length
    }
  }
}
