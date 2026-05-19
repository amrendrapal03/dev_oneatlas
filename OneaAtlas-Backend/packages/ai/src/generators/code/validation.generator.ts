import type {
  EntitySchema,
  FieldSchema,
  GeneratedFile,
} from '../../shared/types/generation.types';

const EXCLUDED_FIELDS = ['id', 'createdAt', 'updatedAt', 'tenantId'];

const mapZodType = (field: FieldSchema): string => {
  let schema: string;

  if (field.enumValues?.length) {
    schema = `z.enum([${field.enumValues.map((value) => `'${value}'`).join(', ')}])`;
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

  if (field.prismaType === 'String' && !field.enumValues?.length) {
    if (/email/i.test(field.name)) schema += '.email()';
    if (/url|website/i.test(field.name)) schema += '.url()';
    if (field.minLength) schema += `.min(${field.minLength})`;
    if (field.maxLength) schema += `.max(${field.maxLength})`;
  }

  if (!field.isRequired || field.isNullable) schema += '.optional()';

  return schema;
};

const buildShape = (entity: EntitySchema): string => {
  return entity.fields
    .filter((field) => !EXCLUDED_FIELDS.includes(field.name))
    .map((field) => `  ${field.name}: ${mapZodType(field)},`)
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

export const ${entity.name}CreateSchema = z.object({
${shape}
});

export const ${entity.name}UpdateSchema = ${entity.name}CreateSchema.partial();

export type ${entity.name}CreateInput = z.infer<typeof ${entity.name}CreateSchema>;
export type ${entity.name}UpdateInput = z.infer<typeof ${entity.name}UpdateSchema>;
`,
  };
};

export const validationGenerator = {
  generate: generateValidationModule,
};

export default validationGenerator;
