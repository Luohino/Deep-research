import { Model } from '@/lib/types/models'

export const CUSTOM_MODELS: Model[] = [
  // ─── Google Gemini (verified from ListModels API) ─────────────
  
  // Most Powerful (latest aliases)
  {
    id: 'gemini-pro-latest',
    name: 'Gemini Pro Latest · Slow (Most Powerful)',
    provider: 'Google',
    providerId: 'google'
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro · Slow',
    provider: 'Google',
    providerId: 'google'
  },

  // Balanced
  {
    id: 'gemini-flash-latest',
    name: 'Gemini Flash Latest · Medium',
    provider: 'Google',
    providerId: 'google'
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash · Medium',
    provider: 'Google',
    providerId: 'google'
  },

  // Fast
  {
    id: 'gemini-2.0-flash',
    name: 'Gemini 2.0 Flash · Fast',
    provider: 'Google',
    providerId: 'google'
  },

  // Fastest / Cheapest
  {
    id: 'gemini-flash-lite-latest',
    name: 'Gemini Flash Lite Latest · Fastest',
    provider: 'Google',
    providerId: 'google'
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash Lite · Fastest',
    provider: 'Google',
    providerId: 'google'
  },
  {
    id: 'gemini-2.0-flash-lite',
    name: 'Gemini 2.0 Flash Lite · Fastest',
    provider: 'Google',
    providerId: 'google'
  },

  // ─── NVIDIA / Llama ──────────────────────────────────────────
  {
    id: 'meta/llama-3.1-70b-instruct',
    name: 'Llama 3.1 70B · Fast',
    provider: 'NVIDIA',
    providerId: 'openai-compatible'
  }
]
