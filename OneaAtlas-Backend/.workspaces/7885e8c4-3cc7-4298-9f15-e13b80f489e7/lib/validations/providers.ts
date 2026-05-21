import { z } from 'zod';

/**
 * Validation schema for Provider
 * Auto-generated with semantic intelligence
 */

export const ProviderCreateSchema = z.object({
  providerId: z.string().min(1, "Must be at least 1 characters"),
  fullName: z.string().min(1, "Must be at least 1 characters"),
  specialty: z.string().min(1, "Must be at least 1 characters").optional(),
});

export const ProviderUpdateSchema = ProviderCreateSchema.partial();

export type ProviderCreateInput = z.infer<typeof ProviderCreateSchema>;
export type ProviderUpdateInput = z.infer<typeof ProviderUpdateSchema>;

/**
 * Helper to validate Provider data
 */
export async function validateProvider(data: unknown) {
  try {
    return await ProviderCreateSchema.parseAsync(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.flatten().fieldErrors,
      };
    }
    throw error;
  }
}
