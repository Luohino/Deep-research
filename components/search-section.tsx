'use client'

import { UseChatHelpers } from '@ai-sdk/react'
import { Check, Search as SearchIcon } from 'lucide-react'

import type { SearchResults as TypeSearchResults } from '@/lib/types'
import type { ToolPart, UIDataTypes, UIMessage, UITools } from '@/lib/types/ai'

import { useArtifact } from '@/components/artifact/artifact-context'

import { CollapsibleMessage } from './collapsible-message'
import { SearchSkeleton } from './default-skeleton'
import ProcessHeader from './process-header'
import { SearchResults } from './search-results'
import { SearchResultsImageSection } from './search-results-image'
import { SourceFavicons } from './source-favicons'
import {
    createVideoSearchResults,
    VideoSearchResults
} from './video-search-results'

interface SearchSectionProps {
  tool: ToolPart<'search'>
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  status?: UseChatHelpers<UIMessage<unknown, UIDataTypes, UITools>>['status']
  borderless?: boolean
  isFirst?: boolean
  isLast?: boolean
}

export function SearchSection({
  tool,
  isOpen,
  onOpenChange,
  status,
  borderless,
  isFirst = false,
  isLast = false
}: SearchSectionProps) {
  const isLoading = status === 'submitted' || status === 'streaming'

  const isToolLoading =
    tool.state === 'input-streaming' || tool.state === 'input-available'

  // Handle streaming output states
  const output = tool.state === 'output-available' ? tool.output : undefined
  const isSearching = output?.state === 'searching'
  const searchResults: TypeSearchResults | undefined =
    output?.state === 'complete' ? output : undefined

  const isError = tool.state === 'output-error'
  const errorMessage = tool.errorText || 'Search failed'
  const query = tool.input?.query || output?.query || ''
  const includeDomains = tool.input?.include_domains
  const safeIncludeDomains = Array.isArray(includeDomains) ? includeDomains : []
  const includeDomainsString =
    safeIncludeDomains.length > 0
      ? ` [${safeIncludeDomains.join(', ')}]`
      : ''

  const { open } = useArtifact()

  const totalResults =
    (searchResults?.results?.length || 0) +
    (searchResults?.videos?.length || 0) +
    (searchResults?.images?.length || 0)

  const header = (
    <ProcessHeader
      onInspect={() => open(tool)}
      isLoading={isLoading && (isToolLoading || isSearching)}
      ariaExpanded={isOpen}
      label={
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1 px-1.5 rounded-lg bg-primary/10 border border-primary/20 shrink-0">
            <SearchIcon className="h-3.5 w-3.5 text-primary" />
          </div>
          <span className="truncate font-bold tracking-tight text-foreground/90">{query || 'Searching...'}</span>
        </div>
      }
      meta={
        searchResults && totalResults > 0 ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
              <Check className="h-3 w-3 text-green-500" />
              <span className="text-[10px] font-black text-green-500 uppercase tracking-tighter">{totalResults}</span>
            </div>
            {searchResults.results && searchResults.results.length > 0 && (
              <SourceFavicons results={searchResults.results} maxDisplay={3} />
            )}
          </div>
        ) : undefined
      }
    />
  )

  return (
    <div className="relative group/section">
      {/* Premium Vertical Rail */}
      {borderless && !isLast && (
        <div className="absolute left-[19.5px] w-px bg-gradient-to-b from-border/50 to-transparent h-full top-10 -z-10" />
      )}
      
      <CollapsibleMessage
        role="assistant"
        isCollapsible={true}
        header={header}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        showIcon={false}
        showBorder={!borderless}
        variant="default"
        showSeparator={false}
        headerClickBehavior="split"
      >
        <div className="flex mt-2">
          {/* Spacing for Rail */}
          {borderless && <div className="w-[40px] shrink-0" />}
          
          <div className="flex-1 space-y-6">
            {/* Images - Top Priority Visuals */}
            {searchResults &&
              searchResults.images &&
              searchResults.images.length > 0 && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-500">
                  <SearchResultsImageSection
                    images={searchResults.images.slice(0, 12)}
                    query={query}
                  />
                </div>
              )
            }

            {/* Main Sources Grid */}
            {searchResults?.results && searchResults.results.length > 0 ? (
              <div className="animate-in fade-in slide-in-from-top-4 duration-700 delay-150">
                <div className="flex items-center gap-3 mb-3 px-1">
                   <div className="h-px flex-1 bg-border/30" />
                   <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Sources</span>
                   <div className="h-px w-12 bg-border/30" />
                </div>
                <SearchResults results={searchResults.results} />
              </div>
            ) : null}

            {/* Videos - Secondary Content */}
            {searchResults &&
              searchResults.videos &&
              searchResults.videos.length > 0 && (
                <div className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300">
                  <div className="flex items-center gap-3 mb-3 px-1">
                     <div className="h-px flex-1 bg-border/30" />
                     <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Videos</span>
                     <div className="h-px w-12 bg-border/30" />
                  </div>
                  <VideoSearchResults
                    results={createVideoSearchResults(searchResults, query)}
                  />
                </div>
              )}

            {isError && (
              <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/5 text-sm text-destructive font-medium">
                {errorMessage}
              </div>
            )}

            {((isLoading && isToolLoading) || isSearching) && (
              <div className="py-4">
                <SearchSkeleton />
              </div>
            )}
          </div>
        </div>
      </CollapsibleMessage>
    </div>
  )
}
