/* eslint-disable @next/next/no-img-element */
'use client'

import { cn } from '@/lib/utils'
import { getProxiedImageUrl } from '@/lib/utils/url'
import {
    type Dispatch,
    type SetStateAction,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from 'react'

import { SearchResultImage } from '@/lib/types'

import {
    Carousel,
    type CarouselApi,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious
} from '@/components/ui/carousel'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from '@/components/ui/dialog'
import { ExternalLink } from 'lucide-react'

interface SearchResultsImageSectionProps {
  images: SearchResultImage[]
  query?: string
  displayMode?: 'preview' | 'full'
}

type NormalizedImage = {
  id: string
  url: string
  description: string
  source?: string
  link?: string
}

type FilterStatus = 'loading' | 'ready' | 'empty'

interface FilteredImagesState {
  status: FilterStatus
  images: NormalizedImage[]
}

const normalizeImages = (images: SearchResultImage[]): NormalizedImage[] => {
  if (!images || images.length === 0) {
    return []
  }

  return images.map((image, index) => {
    if (typeof image === 'string') {
      return {
        id: `${index}-${image}`,
        url: image,
        description: '',
        source: '',
        link: image
      }
    }

    const url = image.url ?? ''
    return {
      id: `${index}-${url}`,
      url,
      description: image.description ?? '',
      source: image.source ?? '',
      link: image.link ?? url
    }
  })
}

const useFilteredImages = (images: SearchResultImage[]) => {
  const normalizedImages = useMemo(() => normalizeImages(images), [images])
  const previousIdsRef = useRef<string | null>(null)

  const [state, setState] = useState<FilteredImagesState>(() => ({
    status: normalizedImages.length === 0 ? 'empty' : 'loading',
    images: []
  }))

  useEffect(() => {
    const normalizedKey = normalizedImages.map(image => image.id).join('|')

    if (normalizedImages.length === 0) {
      setState({ status: 'empty', images: [] })
      previousIdsRef.current = normalizedKey
      return
    }

    if (typeof window === 'undefined') {
      setState({ status: 'ready', images: normalizedImages })
      previousIdsRef.current = normalizedKey
      return
    }

    if (previousIdsRef.current === normalizedKey) {
      setState(prevState => {
        if (prevState.status === 'ready') {
          return prevState
        }

        return {
          status: 'ready',
          images:
            prevState.images.length > 0 ? prevState.images : normalizedImages
        }
      })
      return
    }

    previousIdsRef.current = normalizedKey

    let cancelled = false
    setState({ status: 'loading', images: [] })

    const preloadImage = (image: NormalizedImage) =>
      new Promise<NormalizedImage>(resolve => {
        if (!image.url) {
          resolve(image)
          return
        }

        const img = new window.Image()
        img.onload = () => resolve(image)
        img.onerror = () => resolve(image)
        img.src = getProxiedImageUrl(image.url)
      })

    Promise.all(normalizedImages.map(preloadImage)).then(results => {
      if (cancelled) {
        return
      }

      setState({ status: 'ready', images: results })
    })

    return () => {
      cancelled = true
    }
  }, [normalizedImages])

  const removeImage = useCallback((id: string) => {
    setState(prevState => {
      if (prevState.status === 'loading') {
        return prevState
      }

      const remaining = prevState.images.filter(image => image.id !== id)
      return {
        status: remaining.length === 0 ? 'empty' : 'ready',
        images: remaining
      }
    })
  }, [])

  const displayImages =
    state.status === 'loading' ? normalizedImages : state.images

  return {
    status: state.status,
    filteredImages: state.images,
    displayImages,
    removeImage
  }
}

const useCarouselMetrics = ({
  api,
  imageCount,
  selectedIndex,
  setSelectedIndex
}: {
  api: CarouselApi | undefined
  imageCount: number
  selectedIndex: number
  setSelectedIndex: Dispatch<SetStateAction<number>>
}) => {
  const [current, setCurrent] = useState(() =>
    imageCount > 0 ? Math.min(selectedIndex + 1, imageCount) : 0
  )

  useEffect(() => {
    if (!api) {
      if (imageCount === 0) {
        setCurrent(0)
      } else {
        setCurrent(Math.min(selectedIndex + 1, imageCount))
      }
      return
    }

    const handleSelect = () => {
      setCurrent(api.selectedScrollSnap() + 1)
    }

    handleSelect()
    api.on('select', handleSelect)

    return () => {
      api.off('select', handleSelect)
    }
  }, [api, imageCount, selectedIndex])

  useEffect(() => {
    setSelectedIndex(prevIndex => {
      if (imageCount === 0) {
        return 0
      }
      return Math.min(prevIndex, imageCount - 1)
    })
  }, [imageCount, setSelectedIndex])

  useEffect(() => {
    if (!api || imageCount === 0) {
      if (imageCount === 0) {
        setCurrent(0)
      }
      return
    }

    const clampedIndex = Math.min(selectedIndex, imageCount - 1)
    api.scrollTo(clampedIndex, false)
  }, [api, selectedIndex, imageCount])

  return { current }
}

const cornerClassForIndex = (actualIndex: number, isFullMode: boolean) => {
  if (!isFullMode) {
    return 'rounded-lg'
  }

  if (actualIndex === 0) return 'rounded-tl-lg'
  if (actualIndex === 1) return 'rounded-tr-lg'
  if (actualIndex === 2) return 'rounded-bl-lg'
  if (actualIndex === 4) return 'rounded-br-lg'

  return ''
}

export const SearchResultsImageSection: React.FC<
  SearchResultsImageSectionProps
> = ({ images, query, displayMode = 'preview' }) => {
  const [api, setApi] = useState<CarouselApi>()
  const [selectedIndex, setSelectedIndex] = useState(0)

  const { status, filteredImages, displayImages, removeImage } =
    useFilteredImages(images)

  const filteredCount = filteredImages.length
  const isLoading = status === 'loading'

  const { current } = useCarouselMetrics({
    api,
    imageCount: filteredCount,
    selectedIndex,
    setSelectedIndex
  })

  if (status === 'empty') {
    return null
  }

  const handleSelect = (index: number) => {
    if (!isLoading) {
      setSelectedIndex(index)
    }
  }

  const renderImageGrid = (
    imageSubset: NormalizedImage[],
    gridClasses: string,
    startIndex: number = 0,
    isFullMode: boolean = false
  ) => (
    <div className={gridClasses}>
      {imageSubset.map((image, index) => {
        const actualIndex = startIndex + index
        const cornerClasses = cornerClassForIndex(actualIndex, isFullMode)

        if (isLoading || !image.url) {
          return (
            <div key={image.id} className="aspect-video">
              <div
                className={`h-full w-full bg-muted/40 animate-pulse shadow-inner rounded-xl border border-white/5 ${cornerClasses}`}
              />
            </div>
          )
        }

        return (
          <Dialog key={image.id}>
            <DialogTrigger asChild>
              <div
                className="group aspect-video cursor-pointer relative overflow-hidden rounded-xl bg-muted/20 border border-white/5 shadow-lg hover:shadow-2xl hover:border-white/20 transition-all duration-500 active:scale-[0.98]"
                onClick={() => handleSelect(actualIndex)}
              >
                <img
                  src={getProxiedImageUrl(image.url)}
                  alt={image.description || `Image ${actualIndex + 1}`}
                  className={cn(
                    'h-full w-full object-cover transition-transform duration-700 group-hover:scale-105',
                    cornerClasses
                  )}
                  onError={() => removeImage(image.id)}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                {image.source && (
                  <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/40 rounded-lg flex items-center gap-1.5 backdrop-blur-xl border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0">
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${image.source}&sz=32`}
                      alt=""
                      className="w-3 h-3 rounded-full"
                    />
                    <span className="text-[10px] text-white/90 font-bold tracking-tight lowercase">
                      {image.source}
                    </span>
                  </div>
                )}
              </div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden p-0 border-none bg-background/95 backdrop-blur-xl">
              <div className="flex flex-col h-[90vh]">
                <DialogHeader className="p-6 pb-0">
                  <DialogTitle className="text-xl font-bold tracking-tight">{query}</DialogTitle>
                  <DialogDescription className="text-sm text-balance leading-relaxed pt-1">
                    Identifying source and context for the original result.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="flex-1 flex flex-col justify-center px-12 py-8 min-h-0">
                  <Carousel
                    setApi={setApi}
                    opts={{
                      startIndex: selectedIndex,
                      loop: filteredCount > 1
                    }}
                    className="w-full h-full"
                  >
                    <CarouselContent className="h-full">
                      {filteredImages.map((img, idx) => (
                        <CarouselItem key={img.id} className="h-full">
                          <div className="flex flex-col h-full gap-6">
                            <div className="flex-1 relative rounded-2xl overflow-hidden bg-black/5 dark:bg-white/5 border border-border/40 min-h-0 group/img">
                              <img
                                src={getProxiedImageUrl(img.url)}
                                alt={img.description || `Image ${idx + 1}`}
                                className="h-full w-full object-contain transition-all duration-700"
                                onError={() => removeImage(img.id)}
                              />
                            </div>
                            <div className="flex flex-col gap-3 px-2 pb-2">
                               {img.source && (
                                 <div className="flex items-center gap-2 text-foreground/60 transition-colors hover:text-foreground">
                                   <img
                                     src={`https://www.google.com/s2/favicons?domain=${img.source}&sz=32`}
                                     alt=""
                                     className="w-4 h-4 rounded-sm border border-border/50"
                                   />
                                   <span className="text-sm font-bold tracking-tight lowercase">
                                     {img.source}
                                   </span>
                                 </div>
                               )}
                               <p className="text-base font-medium leading-relaxed tracking-tight text-foreground/80 max-w-2xl">
                                 {img.description || 'No description provided for this visual.'}
                               </p>
                            </div>
                          </div>
                        </CarouselItem>
                      ))}
                    </CarouselContent>
                    <CarouselPrevious className="hidden sm:flex -left-16 h-12 w-12 border-border/40 bg-background/50 hover:bg-background shadow-xl backdrop-blur-md transition-all active:scale-90" />
                    <CarouselNext className="hidden sm:flex -right-16 h-12 w-12 border-border/40 bg-background/50 hover:bg-background shadow-xl backdrop-blur-md transition-all active:scale-90" />
                  </Carousel>
                </div>

                <div className="mt-auto px-6 py-4 flex items-center justify-between border-t border-border/40 bg-muted/20 backdrop-blur-sm">
                   <div className="flex items-center gap-3">
                     <span className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-[0.2em]">
                       Artifact View
                     </span>
                     <div className="h-3 w-px bg-border/60" />
                     <span className="text-[10px] font-bold text-foreground/40 tabular-nums">
                       {current} / {filteredCount}
                     </span>
                   </div>
                    <a
                      href={filteredImages[selectedIndex]?.link || filteredImages[selectedIndex]?.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-2.5 text-xs bg-primary text-primary-foreground px-6 py-2.5 rounded-full hover:brightness-110 active:scale-95 transition-all font-bold shadow-lg shadow-primary/20"
                    >
                      Visit Source
                      <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )
      })}
    </div>
  )

  if (displayMode === 'full') {
    return (
      <div className="flex flex-col gap-2">
        {renderImageGrid(displayImages, 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2', 0, true)}
      </div>
    )
  }

  const previewImages = displayImages.slice(0, 12)
  return renderImageGrid(previewImages, 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2')
}
