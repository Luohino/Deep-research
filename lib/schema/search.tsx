import { DeepPartial } from 'ai'
import { z } from 'zod'

import { getSearchTypeDescription } from '@/lib/utils/search-config'

/**
 * Preprocessor that handles the model passing arrays as JSON strings.
 * e.g. "[\"news\"]" → ["news"], ["news"] → ["news"], null → []
 */
function parseArrayField<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.preprocess(
    (val) => {
      if (val === null || val === undefined) return []
      if (Array.isArray(val)) return val
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val)
          return Array.isArray(parsed) ? parsed : []
        } catch {
          return []
        }
      }
      return []
    },
    z.array(itemSchema)
  )
}

export const searchSchema = z.object({
  query: z.string().describe('The query to search for'),
  type: z
    .enum(['general', 'optimized'])
    .optional()
    .default('optimized')
    .describe(getSearchTypeDescription()),
  content_types: parseArrayField(z.enum(['web', 'video', 'image', 'news']))
    .optional()
    .default(['web'])
    .describe(
      'Types of content to include in search results. Only applicable when type is "general" and a dedicated general search provider is configured. Ignored otherwise.'
    ),
  max_results: z
    .coerce.number()
    .optional()
    .default(20)
    .describe('The maximum number of results to return. default is 20'),
  search_depth: z
    .string()
    .optional()
    .default('basic')
    .describe(
      'The depth of the search. Allowed values are "basic" or "advanced"'
    ),
  include_domains: parseArrayField(z.string())
    .optional()
    .default([])
    .describe(
      'A list of domains to specifically include in the search results. Default is None, which includes all domains.'
    ),
  exclude_domains: parseArrayField(z.string())
    .optional()
    .default([])
    .describe(
      "A list of domains to specifically exclude from the search results. Default is None, which doesn't exclude any domains."
    )
})

// Strict schema with all fields required (for OpenAI o-models)
export const strictSearchSchema = z.object({
  query: z.string().describe('The query to search for'),
  type: z.enum(['general', 'optimized']).describe(getSearchTypeDescription()),
  content_types: parseArrayField(z.enum(['web', 'video', 'image', 'news']))
    .describe(
      'Types of content to include in search results. Only applicable when type is "general" and a dedicated general search provider is configured. Ignored otherwise.'
    ),
  max_results: z.coerce.number().describe('The maximum number of results to return. (default 20)'),
  search_depth: z
    .enum(['basic', 'advanced'])
    .describe('The depth of the search'),
  include_domains: parseArrayField(z.string())
    .optional()
    .default([])
    .describe(
      'A list of domains to specifically include in the search results. Default is None, which includes all domains.'
    ),
  exclude_domains: parseArrayField(z.string())
    .optional()
    .default([])
    .describe(
      "A list of domains to specifically exclude from the search results. Default is None, which doesn't exclude any domains."
    )
})

/**
 * Returns the appropriate search schema based on the full model name.
 * Uses the strict schema for OpenAI models starting with 'o'.
 */
export function getSearchSchemaForModel(fullModel: string) {
  const [provider, modelName] = fullModel?.split(':') ?? []
  const useStrictSchema =
    (provider === 'openai' || provider === 'azure') &&
    modelName?.startsWith('o')

  if (useStrictSchema) {
    return strictSearchSchema
  } else {
    return searchSchema
  }
}

export type PartialInquiry = DeepPartial<typeof searchSchema>
