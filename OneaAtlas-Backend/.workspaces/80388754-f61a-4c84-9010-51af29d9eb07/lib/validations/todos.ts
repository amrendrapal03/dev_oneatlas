import { z } from 'zod';

/**
 * Validation schema for Todo
 * Auto-generated with semantic intelligence
 */

export const TodoCreateSchema = z.object({
  title: z.string().min(1, "Must be at least 1 characters"),
  description: z.string().min(1, "Must be at least 1 characters").max(2000, "Must be no more than 2000 characters").optional(),
  dueDate: z.coerce.date().optional(),
  completed: z.coerce.boolean(),
  priority: z.string().min(1, "Must be at least 1 characters").optional(), // Relative importance or urgency
});

export const TodoUpdateSchema = TodoCreateSchema.partial();

export type TodoCreateInput = z.infer<typeof TodoCreateSchema>;
export type TodoUpdateInput = z.infer<typeof TodoUpdateSchema>;

/**
 * Helper to validate Todo data
 */
export async function validateTodo(data: unknown) {
  try {
    return await TodoCreateSchema.parseAsync(data);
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
