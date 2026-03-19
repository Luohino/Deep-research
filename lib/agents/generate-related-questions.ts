import { generateText, type ModelMessage } from 'ai'

import { getRelatedQuestionsModel } from '../config/model-types'
import { getModel } from '../utils/registry'
import { isTracingEnabled } from '../utils/telemetry'

import { RELATED_QUESTIONS_PROMPT } from './prompts/related-questions-prompt'

/**
 * Generates related questions using plain text output + manual parsing.
 * Uses `generateText` instead of `Output.array()` because NVIDIA NIM models
 * don't support structured JSON schema outputs via the OpenAI-compatible API.
 */
export async function generateRelatedQuestions(
  messages: ModelMessage[],
  abortSignal?: AbortSignal,
  parentTraceId?: string
): Promise<Array<{ question: string }>> {
  const relatedModel = getRelatedQuestionsModel()
  const modelId = `${relatedModel.providerId}:${relatedModel.id}`

  try {
    const { text } = await generateText({
      model: getModel(modelId),
      system: RELATED_QUESTIONS_PROMPT,
      messages: [
        ...messages,
        {
          role: 'user',
          content:
            'Based on the conversation history and search results, generate exactly 3 unique follow-up questions. Output ONLY the 3 questions, one per line, with no numbering, bullets, or extra text.'
        }
      ],
      abortSignal,
      experimental_telemetry: {
        isEnabled: isTracingEnabled(),
        functionId: 'related-questions',
        metadata: {
          modelId,
          agentType: 'related-questions-generator',
          messageCount: messages.length,
          ...(parentTraceId && {
            langfuseTraceId: parentTraceId,
            langfuseUpdateParent: false
          })
        }
      }
    })

    // Parse the plain text output: split by newlines, clean up, filter empties
    const questions = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 5 && line.endsWith('?'))
      .slice(0, 3)
      .map(question => ({ question }))

    return questions.length > 0 ? questions : []
  } catch (error) {
    console.warn('Related questions generation failed:', error)
    return []
  }
}

// Keep backward compat alias used by stream-related-questions.ts
export const createRelatedQuestionsStream = generateRelatedQuestions
