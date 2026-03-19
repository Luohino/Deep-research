
import { SearchMode } from '@/lib/types/search'

import { IconLogoOutline } from '@/components/ui/icons'

export interface SearchModeConfig {
  value: SearchMode
  label: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  color: string
  image?: string
}

// Centralized search mode configuration - only Deep Research (Adaptive) mode
export const SEARCH_MODE_CONFIGS: SearchModeConfig[] = [
  {
    value: 'adaptive',
    label: 'Deep Research',
    description: 'Adaptive agentic search with intelligent query understanding',
    icon: IconLogoOutline,
    color: 'text-violet-500',
    image: '/images/deep-research.jpg'
  }
]

// Helper function to get a specific mode config
export function getSearchModeConfig(
  mode: SearchMode
): SearchModeConfig | undefined {
  return SEARCH_MODE_CONFIGS.find(config => config.value === mode)
}
