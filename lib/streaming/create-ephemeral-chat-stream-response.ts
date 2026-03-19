import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateText,
  pruneMessages,
  smoothStream,
  UIMessage,
  UIMessageStreamWriter
} from 'ai'
import { randomUUID } from 'crypto'
import { Langfuse } from 'langfuse'

import { researcher } from '@/lib/agents/researcher'
import { getModel } from '@/lib/utils/registry'
import { isTracingEnabled } from '@/lib/utils/telemetry'

import {
  getMaxAllowedTokens,
  shouldTruncateMessages,
  truncateMessages
} from '../utils/context-window'

import { streamRelatedQuestions } from './helpers/stream-related-questions'
import { stripReasoningParts } from './helpers/strip-reasoning-parts'
import { BaseStreamConfig } from './types'

type EphemeralStreamConfig = Pick<
  BaseStreamConfig,
  'model' | 'abortSignal' | 'searchMode' | 'modelType'
> & {
  messages: UIMessage[]
  chatId?: string
}

/** Patterns that should be answered directly without going through the ToolLoopAgent */
const CASUAL_PATTERN = /^(h+i+|hey+|hello+|howdy|greetings|sup|yo|bye|goodbye|thanks?|thank you|ok+|cool+|great|nice|awesome|got it|sure|alright)[\s!?.]*$/i
const SELF_IDENTITY_PATTERN = /\b(who|what)\s+(are|is)\s+you\b|\bwho\s+(made|built|created)\s+you\b|\bwhat\s+can\s+you\s+do\b/i

function isCasualMessage(text: string): boolean {
  const trimmed = text.trim()
  // Very short messages (under 30 chars) that match casual patterns
  if (trimmed.length < 30 && CASUAL_PATTERN.test(trimmed)) return true
  // Identity questions about the AI
  if (SELF_IDENTITY_PATTERN.test(trimmed)) return true
  return false
}

const CASUAL_SYSTEM_PROMPT = `Your name is Lutervyn Deep Research, an AI-powered deep research assistant built by Luohino.
When responding to greetings, introduce yourself warmly and briefly.
When asked who you are or what you can do, describe yourself as Lutervyn Deep Research by Luohino.
Always respond in plain, friendly text. Never mention tools, functions, or JSON.`

/**
 * Detects messages with multiple distinct questions/topics and splits them.
 * Handles patterns like "who is X? who is Y? what is Z?" OR mixed formats
 * like "what happened this week? latest AI news latest economy update what is OpenAI?"
 */
function extractMultipleQuestions(text: string): string[] | null {
  const trimmed = text.trim()
  // Must have at least 2 question marks
  const questionMarkCount = (trimmed.match(/\?/g) || []).length
  if (questionMarkCount < 2) return null

  // Split on ? followed by whitespace and then a question/topic-starting word
  const parts = trimmed
    .split(/\?\s+(?=who\s|what\s|when\s|where\s|why\s|how\s|is\s|are\s|can\s|tell\s|explain\s|compare\s|define\s|latest\s|recent\s|give\s|find\s|list\s)/i)
    .map(p => p.trim())
    .filter(p => p.length > 3)
    .map(p => (p.endsWith('?') ? p : p + '?'))

  // Trigger if we found 2+ distinct parts AND at least 2 question marks
  if (parts.length >= 2 && questionMarkCount >= 2) return parts
  return null
}

export async function createEphemeralChatStreamResponse(
  config: EphemeralStreamConfig
): Promise<Response> {
  const { messages, model, abortSignal, searchMode, modelType, chatId } = config

  if (!messages || messages.length === 0) {
    return new Response('messages are required', {
      status: 400,
      statusText: 'Bad Request'
    })
  }

  // Create parent trace ID for grouping all operations
  let parentTraceId: string | undefined
  let langfuse: Langfuse | undefined

  if (isTracingEnabled()) {
    parentTraceId = randomUUID()
    langfuse = new Langfuse()

    langfuse.trace({
      id: parentTraceId,
      name: 'research',
      metadata: {
        chatId,
        userId: 'guest',
        modelId: `${model.providerId}:${model.id}`,
        trigger: 'submit-message',
        modelType
      }
    })
  }

  const stream = createUIMessageStream<UIMessage>({
    execute: async ({ writer }: { writer: UIMessageStreamWriter }) => {
      try {
        const isOpenAI = `${model.providerId}:${model.id}`.startsWith('openai:')
        const messagesToConvert = isOpenAI
          ? stripReasoningParts(messages)
          : messages

        let modelMessages = await convertToModelMessages(messagesToConvert)

        modelMessages = pruneMessages({
          messages: modelMessages,
          reasoning: 'before-last-message',
          toolCalls: 'before-last-2-messages',
          emptyMessages: 'remove'
        })

        if (shouldTruncateMessages(modelMessages, model)) {
          const maxTokens = getMaxAllowedTokens(model)
          modelMessages = truncateMessages(modelMessages, maxTokens, model.id)
        }

        // --- Casual message interceptor ---
        // Bypass the ToolLoopAgent for greetings and identity questions
        // to prevent the model outputting "no function to call" meta-commentary
        const lastUserMsg = [...modelMessages].reverse().find(m => m.role === 'user')
        const lastUserText = typeof lastUserMsg?.content === 'string'
          ? lastUserMsg.content
          : Array.isArray(lastUserMsg?.content)
          ? lastUserMsg.content.filter((p: any) => p.type === 'text').map((p: any) => p.text).join(' ')
          : ''

        if (isCasualMessage(lastUserText)) {
          const { text } = await generateText({
            model: getModel(`${model.providerId}:${model.id}`),
            system: CASUAL_SYSTEM_PROMPT,
            messages: modelMessages,
            abortSignal
          })
          const textId = randomUUID()
          writer.write({ type: 'text-start', id: textId })
          writer.write({ type: 'text-delta', id: textId, delta: text })
          writer.write({ type: 'text-end', id: textId })
          return
        }
        // --- End casual interceptor ---

        // --- Multi-question splitter ---
        // When the user asks 2+ distinct questions, Llama 3.1 70B cannot reliably
        // chain tool calls for each topic. Instead, run one researcher per question.
        const splitQuestions = extractMultipleQuestions(lastUserText)
        if (splitQuestions && splitQuestions.length >= 2) {
          const baseMessages = modelMessages.slice(0, -1) // everything except last user msg
          let allResponseMessages: any[] = []

          for (const question of splitQuestions) {
            if (abortSignal?.aborted) break
            const questionMessages = [
              ...baseMessages,
              { role: 'user' as const, content: question }
            ]
            const researchAgent = researcher({
              model: `${model.providerId}:${model.id}`,
              modelConfig: model,
              writer,
              parentTraceId,
              searchMode,
              modelType
            })
            const result = await researchAgent.stream({
              messages: questionMessages,
              abortSignal,
              experimental_transform: smoothStream({ chunking: 'word' })
            })
            result.consumeStream()
            writer.merge(
              result.toUIMessageStream({
                messageMetadata: ({ part }) => {
                  if (part.type === 'start') {
                    return {
                      traceId: parentTraceId,
                      searchMode,
                      modelId: `${model.providerId}:${model.id}`
                    }
                  }
                }
              })
            )
            const responseMessages = (await result.response).messages
            if (responseMessages) allResponseMessages = [...allResponseMessages, ...responseMessages]
          }

          // Related questions based on everything researched
          if (allResponseMessages.length > 0) {
            const lastUserMessage = modelMessages.reverse().find(m => m.role === 'user')
            const messagesForQuestions = lastUserMessage
              ? [lastUserMessage, ...allResponseMessages]
              : allResponseMessages
            await streamRelatedQuestions(writer, messagesForQuestions, abortSignal, parentTraceId)
          }
          return
        }
        // --- End multi-question splitter ---


        const researchAgent = researcher({
          model: `${model.providerId}:${model.id}`,
          modelConfig: model,
          writer,
          parentTraceId,
          searchMode,
          modelType
        })

        const result = await researchAgent.stream({
          messages: modelMessages,
          abortSignal,
          experimental_transform: smoothStream({ chunking: 'word' })
        })
        result.consumeStream()
        writer.merge(
          result.toUIMessageStream({
            messageMetadata: ({ part }) => {
              if (part.type === 'start') {
                return {
                  traceId: parentTraceId,
                  searchMode,
                  modelId: `${model.providerId}:${model.id}`
                }
              }
            }
          })
        )

        const responseMessages = (await result.response).messages
        if (responseMessages && responseMessages.length > 0) {
          const lastUserMessage = [...modelMessages]
            .reverse()
            .find(msg => msg.role === 'user')
          const messagesForQuestions = lastUserMessage
            ? [lastUserMessage, ...responseMessages]
            : responseMessages
          await streamRelatedQuestions(
            writer,
            messagesForQuestions,
            abortSignal,
            parentTraceId
          )
        }
      } finally {
        if (langfuse) {
          await langfuse.flushAsync()
        }
      }
    },
    onError: (error: any) => {
      return error instanceof Error ? error.message : String(error)
    }
  })

  return createUIMessageStreamResponse({
    stream,
    consumeSseStream: consumeStream
  })
}
