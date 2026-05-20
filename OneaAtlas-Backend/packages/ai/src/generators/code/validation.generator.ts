import type {
  EntitySchema,
  FieldSchema,
  GeneratedFile,
} from '../../shared/types/generation.types';
import { enumRenderer } from '../shared/enum-renderer';

const EXCLUDED_FIELDS = ['id', 'createdAt', 'updatedAt', 'tenantId'];

/**
 * Map field to Zod validation schema with semantic intelligence
 */
const mapZodType = (field: FieldSchema): string => {
  let schema: string;

  // Handle enum fields with semantic labels
  if (field.enumValues?.length) {
    const validation = enumRenderer.generateEnumValidation(field.enumValues);
    schema = validation;
  } else {
    switch (field.prismaType) {
      case 'Int':
        schema = 'z.coerce.number().int()';
        break;
      case 'Float':
        schema = 'z.coerce.number()';
        break;
      case 'Boolean':
        schema = 'z.coerce.boolean()';
        break;
      case 'DateTime':
        schema = 'z.coerce.date()';
        break;
      case 'String[]':
        schema = 'z.array(z.string())';
        break;
      case 'Int[]':
        schema = 'z.array(z.coerce.number().int())';
        break;
      case 'Json':
        schema = 'z.unknown()';
        break;
      default:
        schema = 'z.string()';
    }
  }

  // Apply semantic validation rules
  if (field.prismaType === 'String' && !field.enumValues?.length) {
    if (field.semanticType === 'email') schema += '.email("Invalid email address")';
    if (field.semanticType === 'url') schema += '.url("Invalid URL")';
    if (field.semanticType === 'phone') {
      schema += '.regex(/^\\+?[1-9]\\d{1,14}$/, "Invalid phone number")';
    }
    if (field.minLength) schema += `.min(${field.minLength}, "Must be at least ${field.minLength} characters")`;
    if (field.maxLength) schema += `.max(${field.maxLength}, "Must be no more than ${field.maxLength} characters")`;
  }

  if (!field.isRequired || field.isNullable) schema += '.optional()';

  return schema;
};

/**
 * Build Zod schema shape from fields
 */
const buildShape = (entity: EntitySchema): string => {
  return entity.fields
    .filter((field) => !EXCLUDED_FIELDS.includes(field.name))
    .map((field) => {
      const fieldName = field.name;
      const schema = mapZodType(field);
      const description = field.description
        ? ` // ${field.description}`
        : '';

      return `  ${fieldName}: ${schema},${description}`;
    })
    .join('\n');
};

export const generateValidationModule = (
  entity: EntitySchema,
): GeneratedFile => {
  const shape = buildShape(entity);

  return {
    filePath: `lib/validations/${entity.nameSlug}.ts`,
    fileType: 'config',
    entityName: entity.name,
    content: `import { z } from 'zod';

/**
 * Validation schema for ${entity.name}
 * Auto-generated with semantic intelligence
 */

export const ${entity.name}CreateSchema = z.object({
${shape}
});

export const ${entity.name}UpdateSchema = ${entity.name}CreateSchema.partial();

export type ${entity.name}CreateInput = z.infer<typeof ${entity.name}CreateSchema>;
export type ${entity.name}UpdateInput = z.infer<typeof ${entity.name}UpdateSchema>;

/**
 * Helper to validate ${entity.name} data
 */
export async function validate${entity.name}(data: unknown) {
  try {
    return await ${entity.name}CreateSchema.parseAsync(data);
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
`,
  };
};

export const validationGenerator = {
  generate: generateValidationModule,
};

export default validationGenerator;
