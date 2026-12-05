import { z } from 'zod'

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    avatarUrl: z.string().trim().url().max(2048).nullish(),
    // Email is read-only after register. Sending the current value is allowed; a different one is rejected in the service.
    email: z.string().trim().toLowerCase().email().max(255).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'At least one field is required')

// Preferences are a free JSON object (see U8 shortcut). Keys are merged, never replaced.
export const updatePreferencesSchema = z.record(z.string().max(64), z.unknown())

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>
