import type { Entity } from '../../shared/types/app-understanding.types';

import type {
  FieldSchema,
  PrismaFieldType,
  UIComponentType,
} from '../../shared/types/generation.types';

interface FieldRule {
  patterns: RegExp[];
  prismaType: PrismaFieldType;
  uiComponent: UIComponentType;
}

const BASE_FIELDS: FieldSchema[] = [
  {
    name: 'id',
    prismaType: 'String',
    isRequired: true,
    isId: true,
    defaultValue: 'cuid()',
    uiComponent: 'Input',
  },
  {
    name: 'createdAt',
    prismaType: 'DateTime',
    isRequired: true,
    defaultValue: 'now()',
    uiComponent: 'DatePicker',
  },
  {
    name: 'updatedAt',
    prismaType: 'DateTime',
    isRequired: true,
    uiComponent: 'DatePicker',
  },
  {
    name: 'tenantId',
    prismaType: 'String',
    isRequired: true,
    uiComponent: 'Input',
  },
];

const FIELD_RULES: FieldRule[] = [
  {
    patterns: [/email/i, /url/i, /website/i],
    prismaType: 'String',
    uiComponent: 'Input',
  },
  {
    patterns: [/description/i, /notes/i, /bio/i, /content/i, /body/i],
    prismaType: 'String',
    uiComponent: 'Textarea',
  },
  {
    patterns: [/price/i, /amount/i, /salary/i, /cost/i, /revenue/i],
    prismaType: 'Float',
    uiComponent: 'NumberInput',
  },
  {
    patterns: [/count/i, /quantity/i, /age/i, /year/i, /reorder/i, /threshold/i, /capacity/i],
    prismaType: 'Int',
    uiComponent: 'NumberInput',
  },
  {
    patterns: [/^is[A-Z]/, /^is[a-z]/],
    prismaType: 'Boolean',
    uiComponent: 'Switch',
  },
  {
    patterns: [/createdAt/i, /updatedAt/i, /date/i, /At$/],
    prismaType: 'DateTime',
    uiComponent: 'DatePicker',
  },
  {
    patterns: [/status/i, /type/i, /category/i, /priority/i],
    prismaType: 'String',
    uiComponent: 'Select',
  },
];

const BUSINESS_DEFAULT_FIELDS: Record<string, string[]> = {
  product: ['sku', 'name', 'description', 'quantity', 'reorderPoint', 'price', 'status'],
  inventory: ['sku', 'name', 'quantity', 'reorderPoint', 'location', 'status'],
  warehouse: ['name', 'code', 'address', 'capacity', 'status'],
  lead: ['name', 'email', 'company', 'stage', 'value', 'status'],
  contact: ['name', 'email', 'phone', 'company', 'status'],
  task: ['title', 'description', 'priority', 'status', 'dueDate'],
  project: ['name', 'description', 'status', 'startDate', 'endDate'],
};

const DEFAULT_FIELD_CONFIG = {
  prismaType: 'String' as PrismaFieldType,
  uiComponent: 'Input' as UIComponentType,
};

function resolveFieldConfig(
  fieldName: string,
): typeof DEFAULT_FIELD_CONFIG {
  for (const rule of FIELD_RULES) {
    const matched = rule.patterns.some((pattern) =>
      pattern.test(fieldName),
    );

    if (matched) {
      return {
        prismaType: rule.prismaType,
        uiComponent: rule.uiComponent,
      };
    }
  }

  return DEFAULT_FIELD_CONFIG;
}

function buildFieldSchema(fieldName: string): FieldSchema {
  const config = resolveFieldConfig(fieldName);

  return {
    name: fieldName,
    prismaType: config.prismaType,
    uiComponent: config.uiComponent,
    isRequired: true,
    isUnique: /email/i.test(fieldName),
    minLength: config.prismaType === 'String' ? 1 : undefined,
    maxLength: /description|notes|content|body/i.test(fieldName) ? 2000 : undefined,
    enumValues: /status/i.test(fieldName)
      ? ['active', 'draft', 'archived']
      : /priority/i.test(fieldName)
        ? ['low', 'medium', 'high']
        : undefined,
  };
}

export function generateFields(entity: Entity): FieldSchema[] {
  const entityKey = entity.name.toLowerCase();
  const inferredDefaults = Object.entries(BUSINESS_DEFAULT_FIELDS)
    .find(([pattern]) => entityKey.includes(pattern))?.[1] ?? [];

  const fieldNames = [
    ...(entity.fields || []),
    ...((entity.attributes || []).map((a: any) => a.name)),
    ...inferredDefaults,
  ];

  const uniqueFieldNames = Array.from(
    new Set(fieldNames.filter(Boolean).filter((name) => !BASE_FIELDS.some((field) => field.name === name))),
  );

  const generatedFields = uniqueFieldNames.map(buildFieldSchema);

  return [...BASE_FIELDS, ...generatedFields];
}

export default generateFields;
