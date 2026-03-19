'use client'

import type { ToolPart } from '@/lib/types/ai'
import { FileText, LayoutDashboard, Sparkles } from 'lucide-react'

export function ReportArtifactContent({ tool }: { tool: ToolPart<'report'> }) {
  const output = tool.state === 'output-available' ? tool.output : undefined
  const input = tool.input
  
  const title = output?.title || input?.title || 'Research Report'
  const content = output?.content || input?.content || ''
  const summary = output?.summary || input?.summary || ''

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border/40 bg-muted/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-foreground">{title}</h2>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold mt-0.5">Deep Research Synthesis</p>
          </div>
        </div>
        <div className="bg-primary/5 border border-primary/20 rounded-full px-3 py-1 flex items-center gap-2">
          <Sparkles className="w-3 h-3 text-primary animate-pulse" />
          <span className="text-[10px] font-bold text-primary uppercase">Expert Analysis</span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 pb-20">
        {/* Summary Card */}
        {summary && (
          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-primary/5 p-5 shadow-sm">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
            <h3 className="text-xs font-bold uppercase tracking-widest text-primary mb-2 flex items-center gap-2">
              <LayoutDashboard className="w-3.5 h-3.5" />
              Executive Summary
            </h3>
            <p className="text-sm text-foreground/80 leading-relaxed font-medium">
              {summary}
            </p>
          </div>
        )}

        {/* Main Report Body */}
        <div className="prose prose-sm dark:prose-invert max-w-none 
          prose-headings:font-bold prose-headings:tracking-tight 
          prose-p:text-foreground/90 prose-p:leading-relaxed prose-p:text-[15px]
          prose-strong:text-primary prose-strong:font-bold
          prose-hr:border-border/40
          animate-in fade-in slide-in-from-bottom-4 duration-700
          whitespace-pre-wrap font-medium">
          {content}
        </div>

        {/* Footer info */}
        <div className="pt-10 border-t border-border/20 flex flex-col items-center text-center space-y-2 opacity-50">
          <FileText className="w-6 h-6 text-muted-foreground" />
          <p className="text-[10px] font-medium text-muted-foreground italic">
            This report was synthesized from multi-source real-time search data and represents the most comprehensive analysis available.
          </p>
        </div>
      </div>
    </div>
  )
}
