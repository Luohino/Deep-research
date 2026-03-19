import { desc, eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { chats, Chat as DBChat } from '@/lib/db/schema'
import { withRLS } from '@/lib/db/with-rls'

interface ChatPageResponse {
  chats: DBChat[]
  nextOffset: number | null
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const offset = parseInt(searchParams.get('offset') || '0', 10)
  const limit = parseInt(searchParams.get('limit') || '20', 10)

  try {
    const userId = await getCurrentUserId()
    console.log('[API /chats] userId resolved:', userId)

    if (!userId) {
      console.log('[API /chats] No userId — returning empty')
      return NextResponse.json<ChatPageResponse>({ chats: [], nextOffset: null })
    }

    const { chats: rows, nextOffset } = await withRLS(userId, async tx => {
      const dbRows = await tx
        .select()
        .from(chats)
        .where(eq(chats.userId, userId))
        .orderBy(desc(chats.createdAt))
        .limit(limit)
        .offset(offset)

      return {
        chats: dbRows,
        nextOffset: dbRows.length === limit ? offset + limit : null
      }
    })

    console.log(`[API /chats] Fetched ${rows.length} rows for user ${userId}`)

    return NextResponse.json<ChatPageResponse>({
      chats: rows,
      nextOffset
    })
  } catch (error) {
    console.error('API route error fetching chats:', error)
    // Return empty results on error rather than 500 to keep the UI from toasting
    return NextResponse.json<ChatPageResponse>(
      { chats: [], nextOffset: null }
    )
  }
}

