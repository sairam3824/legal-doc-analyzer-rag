import { NextRequest } from 'next/server'
import { StreamingTextResponse } from 'ai'
import { openai } from '@/lib/openai-client'
import { vectorStore } from '@/lib/vectorstore'
import {
  enforceRateLimit,
  isInvalidJsonError,
  jsonError,
  logApiError,
  requireApiAuth,
} from '@/lib/api-guards'

export const runtime = 'nodejs'
export const maxDuration = 30

type ChatMessage = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

function isValidChatMessage(message: unknown): message is ChatMessage {
  if (!message || typeof message !== 'object') return false
  const candidate = message as Record<string, unknown>
  const validRoles = new Set(['system', 'user', 'assistant'])
  return (
    typeof candidate.content === 'string' &&
    typeof candidate.role === 'string' &&
    validRoles.has(candidate.role)
  )
}

export async function POST(req: NextRequest) {
  const authError = requireApiAuth(req)
  if (authError) return authError

  const rateLimitError = enforceRateLimit(req, {
    key: 'chat',
    limit: 60,
    windowMs: 60_000,
  })
  if (rateLimitError) return rateLimitError

  try {
    const body = await req.json()
    const { messages, documentId } = body as {
      messages?: unknown
      documentId?: unknown
    }

    if (typeof documentId !== 'string' || !documentId.trim()) {
      return jsonError('Document ID is required', 400)
    }
    if (!Array.isArray(messages) || messages.length === 0 || !messages.every(isValidChatMessage)) {
      return jsonError('Chat messages are required', 400)
    }
    const validatedMessages = messages as ChatMessage[]

    const lastMessage = validatedMessages[validatedMessages.length - 1]
    if (!lastMessage?.content?.trim()) {
      return jsonError('Message content is required', 400)
    }

    const isIndexed = await vectorStore.ensureDocumentIndexed(documentId)
    if (!isIndexed) {
      return jsonError('Document context not found. Please re-upload.', 404)
    }
    
    // Retrieve relevant context from vector store
    const relevantChunks = await vectorStore.search(lastMessage.content, 3, documentId)
    const context = relevantChunks.map(c => c.text).join('\n\n')
    
    const systemMessage = {
      role: 'system' as const,
      content: `You are a legal document assistant. Answer questions based on the provided contract context. 
Be precise, cite specific clauses when possible, and always remind users this is not legal advice.

Context from document:
${context.slice(0, 8000)}`
    }

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      stream: true,
      messages: [systemMessage, ...validatedMessages],
      temperature: 0.2,
    })

    // Convert OpenAI stream to ReadableStream
    const stream = new ReadableStream({
      async start(controller) {
        for await (const chunk of response) {
          const text = chunk.choices[0]?.delta?.content || ''
          if (text) {
            controller.enqueue(new TextEncoder().encode(text))
          }
        }
        controller.close()
      },
    })

    return new StreamingTextResponse(stream)
  } catch (error: unknown) {
    if (isInvalidJsonError(error)) {
      return jsonError('Invalid JSON body', 400)
    }
    logApiError('Chat', error)
    return jsonError('Failed to process chat request', 500)
  }
}
