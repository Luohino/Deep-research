'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { toast } from 'sonner'

import { Chat as DBChat } from '@/lib/db/schema'

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu
} from '@/components/ui/sidebar'

import { ChatHistorySkeleton } from './chat-history-skeleton'
import { ChatMenuItem } from './chat-menu-item'
import { ClearHistoryAction } from './clear-history-action'

interface ChatPageResponse {
  chats: DBChat[]
  nextOffset: number | null
}

const CACHE_KEY = 'chat_history_cache'
const CACHE_MAX_AGE_MS = 5 * 60 * 1000 // 5 minutes

function readCache(): DBChat[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { ts: number; chats: DBChat[] }
    if (Date.now() - parsed.ts > CACHE_MAX_AGE_MS) {
      localStorage.removeItem(CACHE_KEY)
      return null
    }
    return parsed.chats
  } catch {
    return null
  }
}

function writeCache(chats: DBChat[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), chats }))
  } catch {}
}

export function clearHistoryCache() {
  try {
    localStorage.removeItem(CACHE_KEY)
  } catch {}
}

export function ChatHistoryClient() {
  // Always start empty — localStorage is read in useEffect after client mounts
  const [chats, setChats] = useState<DBChat[]>([])
  const [nextOffset, setNextOffset] = useState<number | null>(null)
  // isInitialLoading = true means we have NO data yet and should show the skeleton
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const isFetchingRef = useRef(false)

  const fetchInitialChats = useCallback(async (silent = false) => {
    // `silent` = we already have data showing, don't blank the screen or show skeleton
    if (isFetchingRef.current) return
    isFetchingRef.current = true
    
    // Only show refreshing state if NOT silent
    if (!silent) {
      setIsInitialLoading(true)
    }

    try {
      const response = await fetch(`/api/chats?offset=0&limit=20`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const { chats: dbChats, nextOffset: newNextOffset } =
        (await response.json()) as ChatPageResponse

      // If we got valid data, update it
      if (dbChats && (dbChats.length > 0 || silent)) {
        setChats(dbChats)
        setNextOffset(newNextOffset)
        writeCache(dbChats)
      }
    } catch (error) {
      console.error('Failed to load chat history:', error)
      // Only toast if it's NOT a silent background refresh
      if (!silent) toast.error('Failed to load chat history.')
    } finally {
      isFetchingRef.current = false
      setIsInitialLoading(false)
    }
  }, [])

  // On mount: read cache first for instant display, then always fetch fresh data
  useEffect(() => {
    const cached = readCache()
    if (cached && cached.length > 0) {
      // Show cache immediately so the sidebar isn't blank
      setChats(cached)
      setIsInitialLoading(false)
      // Fetch in background to get fresh data — existing list stays visible
      fetchInitialChats(true)
    } else {
      // No cache — show skeleton while we load from API
      fetchInitialChats(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Listen for new chat events and force refresh (always silent after first load)
  useEffect(() => {
    const handleHistoryUpdate = () => {
      clearHistoryCache()
      fetchInitialChats(true)
    }
    window.addEventListener('chat-history-updated', handleHistoryUpdate)
    return () => window.removeEventListener('chat-history-updated', handleHistoryUpdate)
  }, [fetchInitialChats])

  // REMOVED visibilitychange listener - it was causing excessive and annoying reloads on tab switch
  // Infinite scroll
  const isLoadingMore = useRef(false)
  const fetchMoreChats = useCallback(async () => {
    if (isLoadingMore.current || nextOffset === null) return
    isLoadingMore.current = true
    try {
      const response = await fetch(`/api/chats?offset=${nextOffset}&limit=20`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const { chats: dbChats, nextOffset: newNextOffset } =
        (await response.json()) as ChatPageResponse

      setChats(prev => {
        const updated = [...prev, ...dbChats]
        writeCache(updated)
        return updated
      })
      setNextOffset(newNextOffset)
    } catch (error) {
      console.error('Failed to load more chats:', error)
    } finally {
      isLoadingMore.current = false
    }
  }, [nextOffset])

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || nextOffset === null) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) fetchMoreChats() },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.unobserve(el)
  }, [fetchMoreChats, nextOffset])

  const isHistoryEmpty = !isInitialLoading && chats.length === 0

  return (
    <div className="flex flex-col flex-1 h-full">
      <SidebarGroup>
        <div className="flex items-center justify-between w-full">
          <SidebarGroupLabel className="p-0">History</SidebarGroupLabel>
          <ClearHistoryAction
            empty={isHistoryEmpty}
            onClear={() => {
              clearHistoryCache()
              setChats([])
              setNextOffset(null)
            }}
          />
        </div>
      </SidebarGroup>
      <div className="flex-1 overflow-y-auto mb-2 relative">
        {isInitialLoading ? (
          <div className="py-2">
            <ChatHistorySkeleton />
          </div>
        ) : isHistoryEmpty ? (
          <div className="px-2 text-foreground/30 text-sm text-center py-4">
            No search history
          </div>
        ) : (
          <SidebarMenu>
            {chats.map(
              (chat: DBChat) =>
                chat && <ChatMenuItem key={chat.id} chat={chat} />
            )}
          </SidebarMenu>
        )}
        <div ref={loadMoreRef} style={{ height: '1px' }} />
        {/* Only show skeleton if explicitly loading the first time OR at the very bottom */}
        {isInitialLoading && chats.length === 0 && (
          <div className="py-2">
            <ChatHistorySkeleton />
          </div>
        )}
      </div>
    </div>
  )
}

