import { z } from 'zod';

/**
 * Validation schema for Todoitem
 * Auto-generated with semantic intelligence
 */

export const TodoitemCreateSchema = z.object({
  title: z.string().min(1, "Must be at least 1 characters"),
  description: z.string().min(1, "Must be at least 1 characters").max(2000, "Must be no more than 2000 characters").optional(),
  dueDate: z.coerce.date().optional(),
  isCompleted: z.coerce.boolean(),
  priority: z.string().min(1, "Must be at least 1 characters").optional(), // Relative importance or urgency
});

export const TodoitemUpdateSchema = TodoitemCreateSchema.partial();

export type TodoitemCreateInput = z.infer<typeof TodoitemCreateSchema>;
export type TodoitemUpdateInput = z.infer<typeof TodoitemUpdateSchema>;

/**
 * Helper to validate Todoitem data
 */
export async function validateTodoitem(data: unknown) {
  try {
    return await TodoitemCreateSchema.parseAsync(data);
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
