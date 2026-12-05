import { z } from 'zod'

// Every list item must be grounded in a source. The model is told not to invent facts; this checks the shape.
export const customerAnalysisSchema = z.object({
  summary: z.string().min(1).max(2000),
  needs: z.array(z.string().max(500)).max(10),
  painPoints: z.array(z.string().max(500)).max(10),
  buyingSignals: z.array(z.string().max(500)).max(10),
  concerns: z.array(z.string().max(500)).max(10),
  recommendedNextAction: z.string().max(500),
})

export type CustomerAnalysis = z.infer<typeof customerAnalysisSchema>

// JSON Schema sent to providers that support structured output. Kept in sync with the Zod shape above.
export const customerAnalysisJsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'needs', 'painPoints', 'buyingSignals', 'concerns', 'recommendedNextAction'],
  properties: {
    summary: { type: 'string' },
    needs: { type: 'array', items: { type: 'string' } },
    painPoints: { type: 'array', items: { type: 'string' } },
    buyingSignals: { type: 'array', items: { type: 'string' } },
    concerns: { type: 'array', items: { type: 'string' } },
    recommendedNextAction: { type: 'string' },
  },
}
