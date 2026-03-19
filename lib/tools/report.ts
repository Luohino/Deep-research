import { tool } from 'ai'
import { z } from 'zod'

export const reportTool = tool({
  description: 'Generate a comprehensive, deeply detailed research report with 10-15+ paragraphs. Use this for the final synthesis of all research findings.',
  inputSchema: z.object({
    title: z.string().describe('The title of the research report'),
    content: z.string().describe('The exhaustive, multi-paragraph research report content in Markdown format (10-15+ paragraphs minimum)'),
    summary: z.string().describe('A brief high-level summary of the report')
  }),
  execute: async ({ title, content, summary }) => {
    // This tool is primarily for UI display in artifacts
    return {
      title,
      content,
      summary,
      state: 'complete'
    }
  }
})
