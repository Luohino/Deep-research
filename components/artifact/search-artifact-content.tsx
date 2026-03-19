'use client'

import type { SearchResults as TypeSearchResults } from '@/lib/types'
import type { ToolPart } from '@/lib/types/ai'

import { SearchResults } from '@/components/search-results'
import { SearchResultsImageSection } from '@/components/search-results-image'
import { Section, ToolArgsSection } from '@/components/section'
import {
  createVideoSearchResults,
  VideoSearchResults
} from '@/components/video-search-results'

import { SourceFavicons } from '@/components/source-favicons'
import { Globe, Image, Sparkles } from 'lucide-react'
import { useState } from 'react'


type TabType = 'answer' | 'links' | 'images'

export function SearchArtifactContent({ tool }: { tool: ToolPart<'search'> }) {
  const [activeTab, setActiveTab] = useState<TabType>('answer')

  // Handle streaming output states
  const output = tool.state === 'output-available' ? tool.output : undefined
  const searchResults: TypeSearchResults | undefined =
    output?.state === 'complete' ? output : undefined
  const query = tool.input?.query ?? ''

  const hasResults =
    searchResults &&
    ((searchResults.results && searchResults.results.length > 0) ||
      (searchResults.videos && searchResults.videos.length > 0) ||
      (searchResults.images && searchResults.images.length > 0))

  if (!hasResults) {
    return <div className="p-4">No search results</div>
  }

  // Calculate counts for badges/tooltips
  const resultsCount = searchResults.results?.length ?? 0
  const imagesCount = searchResults.images?.length ?? 0
  const videosCount = searchResults.videos?.length ?? 0

  // No filtering - show all images for maximum volume as requested
  const finalImages = searchResults.images ?? []

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Tab Navigation */}
      <div className="flex items-center gap-1 p-2 border-b border-border/40 bg-muted/20">
        <button
          onClick={() => setActiveTab('answer')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'answer'
              ? 'bg-primary/10 text-primary shadow-sm border border-primary/20'
              : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Answer
        </button>
        <button
          onClick={() => setActiveTab('links')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'links'
              ? 'bg-primary/10 text-primary shadow-sm border border-primary/20'
              : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Links
          {resultsCount > 0 && (
            <span className="ml-1 opacity-60 text-[10px] bg-muted px-1 rounded-sm">
              {resultsCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('images')}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            activeTab === 'images'
              ? 'bg-primary/10 text-primary shadow-sm border border-primary/20'
              : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          <Image className="w-3.5 h-3.5" />
          Images
          {imagesCount > 0 && (
            <span className="ml-1 opacity-60 text-[10px] bg-muted px-1 rounded-sm">
              {imagesCount}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {activeTab === 'answer' && (
          <div className="space-y-4 animate-in fade-in duration-500">
            <ToolArgsSection
              tool="search"
              number={resultsCount + imagesCount + videosCount}
            >
              {query}
            </ToolArgsSection>

            {/* Perplexity-style Sources Preview */}
            {searchResults.results && searchResults.results.length > 0 && (
              <div className="pt-2 animate-in fade-in slide-in-from-top-2 duration-500">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/50">Research Sources</h4>
                  <div className="h-px flex-1 bg-border/20 ml-4"></div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SourceFavicons results={searchResults.results.slice(0, 6)} maxDisplay={6} />
                  {resultsCount > 6 && (
                    <button 
                      onClick={() => setActiveTab('links')}
                      className="text-[10px] font-bold text-primary bg-primary/5 hover:bg-primary/10 px-2 py-1 rounded transition-colors"
                    >
                      +{resultsCount - 6} more
                    </button>
                  )}
                </div>
              </div>
            )}

            {searchResults.answer ? (
              <div className="relative group overflow-hidden rounded-xl border border-border/50 bg-card/30 p-4 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="absolute top-0 right-0 p-2 opacity-20 group-hover:opacity-40 transition-opacity">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90 leading-relaxed font-medium">
                  {searchResults.answer}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 px-6 text-center space-y-3 bg-muted/20 border border-dashed border-border/60 rounded-xl">
                <Globe className="w-10 h-10 text-muted-foreground/30 animate-pulse" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground/80">Synthesizing Answer...</p>
                  <p className="text-xs text-muted-foreground max-w-[280px]">
                    No immediate summary was available. Check the Links and Images tabs for complete raw data while I continue researching.
                  </p>
                </div>
              </div>
            )}
            
            {/* Quick mini-preview of images if they exist - with better title */}
            {finalImages.length > 0 && (
              <div className="pt-6 mt-2 border-t border-border/30">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/50">Top Relevant Visuals</h4>
                  <div className="h-px flex-1 bg-border/20 ml-4"></div>
                </div>
                <SearchResultsImageSection
                  images={finalImages.slice(0, 12)}
                  query={query}
                  displayMode="preview"
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'links' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {searchResults.results && searchResults.results.length > 0 && (
              <Section title="Sources">
                <SearchResults results={searchResults.results} displayMode="list" />
              </Section>
            )}

            {searchResults.videos && searchResults.videos.length > 0 && (
              <Section title="Videos">
                <VideoSearchResults
                  results={createVideoSearchResults(searchResults, query)}
                  displayMode="artifact"
                />
              </Section>
            )}
          </div>
        )}

        {activeTab === 'images' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {searchResults.images && searchResults.images.length > 0 ? (
              <Section title="Full Image Gallery">
                <SearchResultsImageSection
                  images={searchResults.images}
                  query={query}
                  displayMode="full"
                />
              </Section>
            ) : (
              <div className="text-center py-12 text-muted-foreground italic text-sm">
                No images were found for this query in the search results.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
