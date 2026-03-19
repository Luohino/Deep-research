import { NextResponse } from 'next/server'

import { CUSTOM_MODELS } from '@/lib/config/custom-models'
import { isProviderEnabled } from '@/lib/utils/registry'

export async function GET() {
  const availableModels = CUSTOM_MODELS.filter(model =>
    isProviderEnabled(model.providerId)
  )

  return NextResponse.json({ models: availableModels })
}
