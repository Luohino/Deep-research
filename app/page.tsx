import { getCurrentUserId } from '@/lib/auth/get-current-user'

import { Chat } from '@/components/chat'

export default async function Page() {
  const userId = await getCurrentUserId()
  const isGuest =
    (!userId && process.env.ENABLE_GUEST_CHAT === 'true') ||
    process.env.ENABLE_AUTH === 'false'

  return <Chat isGuest={isGuest} />
}
