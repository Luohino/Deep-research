import { ModelMessage, UIMessageStreamWriter } from 'ai'

import { generateRelatedQuestions } from '@/lib/agents/generate-related-questions'
import { generateId } from '@/lib/db/schema'

/**
 * Generates and streams related questions using plain text generation.
 * Replaces the old Output.array() approach which was incompatible with NVIDIA NIM.
 */
export async function streamRelatedQuestions(
  writer: UIMessageStreamWriter,
  messages: ModelMessage[],
  abortSignal?: AbortSignal,
  parentTraceId?: string
): Promise<{
  questionPartId?: string
  questions?: Array<{ question: string }>
}> {
  const lastMessage = messages[messages.length - 1]
  if (!lastMessage || lastMessage.role !== 'assistant') {
    return {}
  }

  const questionPartId = generateId()

  try {
    // Write loading state
    writer.write({
      type: 'data-relatedQuestions',
      id: questionPartId,
      data: { status: 'loading' }
    })

    const questions = await generateRelatedQuestions(
      messages,
      abortSignal,
      parentTraceId
    )

    if (!questions || questions.length === 0) {
      writer.write({
        type: 'data-relatedQuestions',
        id: questionPartId,
        data: { status: 'error' }
      })
      return { questionPartId }
    }

    writer.write({
      type: 'data-relatedQuestions',
      id: questionPartId,
      data: {
        status: 'success',
        questions
      }
    })

    return { questionPartId, questions }
  } catch (error) {
    console.warn('Error generating related questions:', error)

    writer.write({
      type: 'data-relatedQuestions',
      id: questionPartId,
      data: { status: 'error' }
    })

    return { questionPartId }
  }
}
