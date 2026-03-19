'use client'

import { useEffect, useState } from 'react'

import { Check, ChevronDown, Loader2 } from 'lucide-react'

import { Model } from '@/lib/types/models'
import { getCookie, setCookie } from '@/lib/utils/cookies'

import { Button } from './ui/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from './ui/dropdown-menu'

export function ModelSelector({ disabled = false }: { disabled?: boolean }) {
  const [value, setValue] = useState<string>('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [availableModels, setAvailableModels] = useState<Model[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch only the models whose providers are enabled on the server
    fetch('/api/available-models')
      .then(res => res.json())
      .then(data => {
        setAvailableModels(data.models || [])
      })
      .catch(() => setAvailableModels([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (disabled) return
    const savedModel = getCookie('customModelId')
    if (savedModel) {
      setValue(savedModel)
    }
  }, [disabled])

  // If the saved model is no longer in the available list, clear it
  useEffect(() => {
    if (!loading && value && availableModels.length > 0) {
      const isStillAvailable = availableModels.some(m => m.id === value)
      if (!isStillAvailable) {
        setCookie('customModelId', '')
        setValue('')
      }
    }
  }, [loading, availableModels, value])

  const handleModelSelect = (modelId: string) => {
    if (disabled) return
    setCookie('customModelId', modelId)
    setValue(modelId)
    setDropdownOpen(false)
  }

  const selectedOption = availableModels.find(opt => opt.id === value)

  return (
    <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="text-sm rounded-full shadow-none gap-1 transition-all h-8 bg-transparent border-none text-muted-foreground hover:text-foreground"
          disabled={disabled || loading}
        >
          {loading ? (
            <Loader2 className="h-3 w-3 animate-spin opacity-50" />
          ) : null}
          <span className="text-xs font-medium">
            {selectedOption ? selectedOption.name : 'Model'}
          </span>
          <ChevronDown
            className={`h-3 w-3 ml-0.5 opacity-50 transition-transform duration-200 ${
              dropdownOpen ? 'rotate-180' : ''
            }`}
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="min-w-[160px]"
        sideOffset={5}
      >
        <DropdownMenuItem
          onClick={() => handleModelSelect('')}
          className="relative flex items-center cursor-pointer"
        >
          <div className="w-4 h-4 mr-2 flex items-center justify-center">
            {!value && <Check className="h-3 w-3" />}
          </div>
          <span className="text-sm font-medium">Auto (Default)</span>
        </DropdownMenuItem>

        {availableModels.length === 0 && !loading && (
          <DropdownMenuItem disabled className="text-xs text-muted-foreground px-6 py-2">
            No providers configured
          </DropdownMenuItem>
        )}

        {availableModels.map(model => {
          const isSelected = value === model.id
          return (
            <DropdownMenuItem
              key={model.id}
              onClick={() => handleModelSelect(model.id)}
              className="relative flex items-center cursor-pointer"
            >
              <div className="w-4 h-4 mr-2 flex items-center justify-center">
                {isSelected && <Check className="h-3 w-3" />}
              </div>
              <span className="text-sm">{model.name}</span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
