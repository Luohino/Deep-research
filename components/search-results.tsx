'use client'

import Link from 'next/link'
import { useState } from 'react'

import { SearchResultItem } from '@/lib/types'
import { displayUrlName } from '@/lib/utils/domain'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export interface SearchResultsProps {
  results: SearchResultItem[]
  displayMode?: 'grid' | 'list'
}

export function SearchResults({
  results,
  displayMode = 'grid'
}: SearchResultsProps) {
  // State to manage whether to display the results
  const [showAllResults, setShowAllResults] = useState(false)

  const handleViewMore = () => {
    setShowAllResults(true)
  }

  // Logic for grid mode
  const displayedGridResults = showAllResults ? results : results.slice(0, 3)
  const additionalResultsCount = results.length > 3 ? results.length - 3 : 0

  // --- List Mode Rendering ---
  if (displayMode === 'list') {
    return (
      <div className="flex flex-col gap-2">
        {results.map((result, index) => (
          <Link
            href={result.url}
            key={index}
            passHref
            target="_blank"
            className="block"
          >
            <Card className="w-full hover:bg-muted/50 transition-colors">
              <CardContent className="p-2 flex items-start space-x-2">
                <Avatar className="h-4 w-4 mt-1 shrink-0">
                  <AvatarImage
                    src={`https://www.google.com/s2/favicons?domain=${
                      new URL(result.url).hostname
                    }`}
                    alt={new URL(result.url).hostname}
                  />
                  <AvatarFallback className="text-xs">
                    {new URL(result.url).hostname[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="grow overflow-hidden space-y-0.5">
                  <p className="text-sm font-medium line-clamp-1">
                    {result.title || new URL(result.url).pathname}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {result.content}
                  </p>
                  <div className="text-xs text-muted-foreground/80 mt-1 truncate">
                    <span className="underline">
                      {new URL(result.url).hostname}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    )
  }

  // --- Grid Mode Rendering (Existing Logic) ---
  return (
    <div className="flex flex-wrap -m-1.5">
      {displayedGridResults.map((result, index) => (
        <div className="w-1/2 md:w-1/4 p-1.5 min-w-0" key={index}>
          <Link href={result.url} passHref target="_blank" className="h-full">
            <Card className="group h-full bg-muted/20 hover:bg-muted/40 border-white/5 hover:border-white/20 transition-all duration-300 shadow-sm hover:shadow-xl overflow-hidden backdrop-blur-sm">
              <CardContent className="p-3 flex flex-col justify-between h-full min-w-0">
                <p className="text-xs font-medium leading-relaxed line-clamp-2 min-h-[2.5rem] text-foreground/80 group-hover:text-foreground transition-colors">
                  {result.title || result.content}
                </p>
                <div className="mt-3 flex items-center gap-2 min-w-0">
                  <div className="p-0.5 rounded-full bg-white/10 shrink-0">
                    <Avatar className="h-3.5 w-3.5">
                      <AvatarImage
                        src={`https://www.google.com/s2/favicons?domain=${
                          new URL(result.url).hostname
                        }`}
                        alt={new URL(result.url).hostname}
                      />
                      <AvatarFallback className="text-[8px]">
                        {new URL(result.url).hostname[0]}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="text-[10px] font-bold opacity-40 group-hover:opacity-70 truncate min-w-0 tracking-tight transition-opacity uppercase">
                    {displayUrlName(result.url)}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      ))}
      {!showAllResults && additionalResultsCount > 0 && (
        <div className="w-1/2 md:w-1/4 p-1">
          <Card className="flex-1 flex h-full items-center justify-center">
            <CardContent className="p-2">
              <Button
                variant={'link'}
                className="text-muted-foreground"
                onClick={handleViewMore}
              >
                View {additionalResultsCount} more
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
