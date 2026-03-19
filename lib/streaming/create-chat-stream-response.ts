import {
  consumeStream,
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  pruneMessages,
  smoothStream,
  streamText,
  UIMessage,
  UIMessageStreamWriter
} from 'ai'
import { randomUUID } from 'crypto'
import { Langfuse } from 'langfuse'

import { researcher } from '@/lib/agents/researcher'
import { getModel } from '@/lib/utils/registry'
import { isTracingEnabled } from '@/lib/utils/telemetry'

import { createChatWithFirstMessage, loadChat } from '../actions/chat'
import { generateChatTitle } from '../agents/title-generator'
import {
  getMaxAllowedTokens,
  shouldTruncateMessages,
  truncateMessages
} from '../utils/context-window'
import { getTextFromParts } from '../utils/message-utils'
import { perfLog, perfTime } from '../utils/perf-logging'

import { persistStreamResults } from './helpers/persist-stream-results'
import { prepareMessages } from './helpers/prepare-messages'
import { streamRelatedQuestions } from './helpers/stream-related-questions'
import { stripReasoningParts } from './helpers/strip-reasoning-parts'
import type { StreamContext } from './helpers/types'
import { BaseStreamConfig } from './types'

// Constants
const DEFAULT_CHAT_TITLE = 'Untitled'

export async function createChatStreamResponse(
  config: BaseStreamConfig
): Promise<Response> {
  const {
    message,
    model,
    chatId,
    userId,
    trigger,
    messageId,
    abortSignal,
    isNewChat,
    searchMode,
    modelType
  } = config

  // Verify that chatId is provided
  if (!chatId) {
    return new Response('Chat ID is required', {
      status: 400,
      statusText: 'Bad Request'
    })
  }

  // Skip loading chat for new chats optimization
  let initialChat = null
  if (!isNewChat) {
    const loadChatStart = performance.now()
    // Fetch chat data for authorization check and cache it
    initialChat = await loadChat(chatId, userId)
    perfTime('loadChat completed', loadChatStart)

    // Authorization check: if chat exists, it must belong to the user
    if (initialChat && initialChat.userId !== userId) {
      return new Response('You are not allowed to access this chat', {
        status: 403,
        statusText: 'Forbidden'
      })
    }
  } else {
    perfLog('loadChat skipped for new chat')
  }

  // Create parent trace ID for grouping all operations
  let parentTraceId: string | undefined
  let langfuse: Langfuse | undefined

  if (isTracingEnabled()) {
    parentTraceId = randomUUID()
    langfuse = new Langfuse()

    // Create parent trace with name "research"
    langfuse.trace({
      id: parentTraceId,
      name: 'research',
      metadata: {
        chatId,
        userId,
        modelId: `${model.providerId}:${model.id}`,
        trigger
      }
    })
  }

  // Optimization: Save initial chat/message in background as soon as we can
  // This ensures the sidebar entry is created immediately with a fallback title
  let initialSavePromise: Promise<any> | undefined
  if (isNewChat && message && userId) {
    const chatTitle = getTextFromParts(message.parts) || DEFAULT_CHAT_TITLE
    initialSavePromise = createChatWithFirstMessage(
      chatId,
      message,
      userId,
      chatTitle
    )
    // We don't await here — let it run in parallel with the stream start
  }

  // Declare titlePromise in outer scope for onFinish access
  let titlePromise: Promise<string> | undefined

  // Create stream context with trace ID
  const context: StreamContext = {
    chatId,
    userId,
    modelId: `${model.providerId}:${model.id}`,
    messageId,
    trigger,
    initialChat,
    abortSignal,
    parentTraceId, // Add parent trace ID to context
    isNewChat,
    pendingInitialSave: initialSavePromise,
    pendingInitialUserMessage: message
  }

  // Create the stream
  const stream = createUIMessageStream<UIMessage>({
    execute: async ({ writer }: { writer: UIMessageStreamWriter }) => {
      try {
        // Extract user text for routing decisions
        const userText = getTextFromParts(message?.parts).trim()

        // ── FAST-PATH: Zero-Latency Greeting ──────────────────────
        const isGreeting =
          /^(hi|hii|hiii|hello|hey|yo|sup|good morning|good evening|good night|morning|evening|night|howdy|greetings|what's up|whats up|how are you|how r u)[\\s!?.]*$/i.test(
            userText
          )

        if (isGreeting) {
          perfLog('Greeting Zero-Latency Path detected.')
          await prepareMessages(context, message)
          const greetingText = `Hey! 👋 I'm **Lutervyn Deep Research**, your AI-powered deep research assistant built by **Luohino**. Ask me anything and I'll research it for you!`
          writer.write({
            id: randomUUID(),
            role: 'assistant',
            content: greetingText,
            createdAt: new Date()
          })
          perfLog('Greeting Zero-Latency response sent.')
          return
        }

        // ── FAST-PATH: Conversational (non-research) messages ──────
        // Detects messages that don't need web search/research tools
        const needsResearch = /\b(search|find|what is|who is|when did|why did|how does|explain|research|look up|latest|news|current|today|price|weather|compare|difference|vs|versus|summarize|analyze|tell me about|can you tell|what are|what's the|how to|where is|define)\b/i.test(userText)
        
        const isConversational = !needsResearch && userText.length < 120

        if (isConversational) {
          perfLog(`Conversational Fast-Path: "${userText.substring(0, 50)}..."`)

          const messagesToModel = await prepareMessages(context, message)
          let modelMessages = await convertToModelMessages(messagesToModel)
          modelMessages = pruneMessages({
            messages: modelMessages,
            reasoning: 'before-last-message',
            toolCalls: 'before-last-2-messages',
            emptyMessages: 'remove'
          })

          const conversationalResult = streamText({
            model: getModel(`${model.providerId}:${model.id}`),
            system: `You are Lutervyn Deep Research, a helpful AI assistant built by Luohino. For short conversational messages, respond naturally and concisely without using markdown headers or bullet points unless needed.`,
            messages: modelMessages,
            abortSignal,
            experimental_transform: smoothStream({ chunking: 'word' })
          })

          writer.merge(
            conversationalResult.toUIMessageStream({
              messageMetadata: ({ part }) => {
                if (part.type === 'start') {
                  return { searchMode, modelId: context.modelId }
                }
              }
            })
          )

          await conversationalResult.response
          perfLog('Conversational Fast-Path response complete.')
          return
        }

        // ── STANDARD PATH: Full Researcher Agent ──────────────────
        const prepareStart = performance.now()
        perfLog(
          `prepareMessages - Invoked: trigger=${trigger}, isNewChat=${isNewChat}`
        )
        const messagesToModel = await prepareMessages(context, message)
        perfTime('prepareMessages completed (stream)', prepareStart)

        // Get the researcher agent with parent trace ID, search mode, and model type
        const researchAgent = researcher({
          model: context.modelId,
          modelConfig: model,
          writer,
          parentTraceId,
          searchMode,
          modelType
        })

        // For OpenAI models, strip reasoning parts from UIMessages before conversion
        const isOpenAI = context.modelId?.startsWith('openai:') ?? false
        const messagesToConvert = isOpenAI
          ? stripReasoningParts(messagesToModel)
          : messagesToModel

        // Convert to model messages and apply context window management
        let modelMessages = await convertToModelMessages(messagesToConvert)

        modelMessages = pruneMessages({
          messages: modelMessages,
          reasoning: 'before-last-message',
          toolCalls: 'before-last-2-messages',
          emptyMessages: 'remove'
        })

        if (shouldTruncateMessages(modelMessages, model)) {
          const maxTokens = getMaxAllowedTokens(model)
          const originalCount = modelMessages.length
          modelMessages = truncateMessages(modelMessages, maxTokens, model.id)

          if (process.env.NODE_ENV === 'development') {
            console.log(
              `Context window limit reached. Truncating from ${originalCount} to ${modelMessages.length} messages`
            )
          }
        }

        // Start title generation in parallel if it's a new chat
        if (!initialChat && message) {
          const userContent = getTextFromParts(message.parts)
          titlePromise = generateChatTitle({
            userMessageContent: userContent,
            modelId: context.modelId,
            abortSignal,
            parentTraceId
          }).catch(error => {
            console.error('Error generating title:', error)
            return DEFAULT_CHAT_TITLE
          })
        }

        const llmStart = performance.now()
        perfLog(
          `researchAgent.stream - Start: model=${context.modelId}, searchMode=${searchMode}`
        )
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
                  modelId: context.modelId
                }
              }
            }
          })
        )

        const responseMessages = (await result.response).messages
        perfTime('researchAgent.stream completed', llmStart)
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
      } catch (error) {
        console.error('Stream execution error:', error)
        throw error
      } finally {
        if (langfuse) {
          await langfuse.flushAsync()
        }
      }
    },
    onError: (error: any) => {
      // console.error('Stream error:', error)
      return error instanceof Error ? error.message : String(error)
    },
    onFinish: async ({ responseMessage, isAborted }) => {
      if (isAborted || !responseMessage) return

      // Persist stream results to database
      await persistStreamResults(
        responseMessage,
        chatId,
        userId,
        titlePromise,
        parentTraceId,
        searchMode,
        context.modelId,
        context.pendingInitialSave,
        context.pendingInitialUserMessage
      )
    }
  })

  return createUIMessageStreamResponse({
    stream,
    consumeSseStream: consumeStream
  })
}
