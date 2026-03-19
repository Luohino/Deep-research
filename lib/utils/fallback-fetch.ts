export const createFallbackFetch = (
  apiKeysString: string | undefined
): typeof fetch => {
  if (!apiKeysString) {
    return fetch
  }

  const apiKeys = apiKeysString.split(',').map((k) => k.trim()).filter(Boolean)

  if (apiKeys.length <= 1) {
    return fetch // No fallback needed if 0 or 1 key
  }

  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let lastResponse: Response | null = null
    let lastError: Error | null = null

    for (let i = 0; i < apiKeys.length; i++) {
      const apiKey = apiKeys[i]
      
      // Clone the headers to safely modify the Authorization
      const headers = new Headers(init?.headers)
      headers.set('Authorization', `Bearer ${apiKey}`)

      try {
        const response = await fetch(input, { ...init, headers })
        lastResponse = response

        if (!response.ok) {
          console.error(`LLM API error with key index ${i}: ${response.status} ${response.statusText}`)
          // If 401 Unauthorized or 429 Too Many Requests, fallback to the next key
          if (response.status === 401 || response.status === 429) {
            continue
          }
        }
        
        // If success or a non-fallback error, return immediately
        return response
      } catch (error: any) {
        lastError = error
        console.error(`LLM API fallback error for key index ${i}: ${error.message}`)
      }
    }

    if (lastResponse) {
      return lastResponse
    }

    throw lastError || new Error('All LLM API keys failed')
  }
}
