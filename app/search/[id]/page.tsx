import { notFound, redirect } from 'next/navigation'

import { UIMessage } from 'ai'

import { loadChat } from '@/lib/actions/chat'
import { getCurrentUserId } from '@/lib/auth/get-current-user'

import { Chat } from '@/components/chat'

export const maxDuration = 60

export async function generateMetadata(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params
  const userId = await getCurrentUserId()
  const isGuest =
    (!userId && process.env.ENABLE_GUEST_CHAT === 'true') ||
    process.env.ENABLE_AUTH === 'false'

  if (isGuest) {
    return { title: 'Search' }
  }

  const chat = await loadChat(id, userId)

  if (!chat) {
    return { title: 'Search' }
  }

  return {
    title: chat.title.toString().slice(0, 50) || 'Search'
  }
}

export default async function SearchPage(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params
  const userId = await getCurrentUserId()
  const isGuest =
    (!userId && process.env.ENABLE_GUEST_CHAT === 'true') ||
    process.env.ENABLE_AUTH === 'false'

  if (isGuest) {
    // Guests cannot view saved chats since they bypass the DB entirely
    return <Chat id={id} isGuest={isGuest} />
  }

  const chat = await loadChat(id, userId)

  if (!chat) {
    notFound()
  }

  if (chat.visibility === 'private' && !userId) {
    redirect('/auth/login')
  }

  const messages: UIMessage[] = chat.messages

  return <Chat key={id} id={id} savedMessages={messages} isGuest={isGuest} />
}
