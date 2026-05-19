import type { AppUnderstanding } from '../../shared/types/app-understanding.types';
import type {
  EntitySchema,
  GeneratedFile,
} from '../../shared/types/generation.types';

const includesAny = (value: string, patterns: string[]): boolean =>
  patterns.some((pattern) => value.includes(pattern));

const inferDomain = (understanding: AppUnderstanding): string => {
  const text = [
    understanding.appName,
    understanding.appType,
    ...understanding.features.map((feature) => feature.name),
    ...understanding.entities.map((entity) => entity.name),
    ...understanding.workflows.map((workflow) => workflow.name),
    understanding.metadata?.rawPrompt ?? '',
  ].join(' ').toLowerCase();

  if (includesAny(text, ['inventory', 'warehouse', 'stock', 'reorder', 'product'])) return 'inventory';
  if (includesAny(text, ['crm', 'lead', 'contact', 'pipeline', 'deal'])) return 'crm';
  if (includesAny(text, ['project', 'kanban', 'task', 'assignee', 'sprint'])) return 'project';
  return 'operations';
};

const domainMetrics = (domain: string): Array<{ label: string; description: string }> => {
  switch (domain) {
    case 'inventory':
      return [
        { label: 'Low stock items', description: 'Products at or below reorder point' },
        { label: 'Warehouse transfers', description: 'Open transfer workflows' },
        { label: 'Reorder queue', description: 'Purchase actions ready for review' },
      ];
    case 'crm':
      return [
        { label: 'New leads', description: 'Recently captured opportunities' },
        { label: 'Pipeline value', description: 'Weighted value across active stages' },
        { label: 'Follow-ups due', description: 'Contacts requiring action today' },
      ];
    case 'project':
      return [
        { label: 'Open tasks', description: 'Work items not yet completed' },
        { label: 'Blocked work', description: 'Tasks requiring intervention' },
        { label: 'Due this week', description: 'Upcoming delivery commitments' },
      ];
    default:
      return [
        { label: 'Active records', description: 'Operational records currently in use' },
        { label: 'Pending actions', description: 'Workflow items waiting for review' },
        { label: 'Recent updates', description: 'Changes made across the app' },
      ];
  }
};

const domainActions = (domain: string): string[] => {
  switch (domain) {
    case 'inventory':
      return ['Create reorder', 'Transfer stock', 'Review low stock'];
    case 'crm':
      return ['Advance lead', 'Schedule follow-up', 'Create opportunity'];
    case 'project':
      return ['Create task', 'Assign owner', 'Move to next stage'];
    default:
      return ['Create record', 'Review queue', 'Export report'];
  }
};

export const generateWorkflowFiles = (
  understanding: AppUnderstanding,
  entities: EntitySchema[],
): GeneratedFile[] => {
  const domain = inferDomain(understanding);
  const metrics = domainMetrics(domain);
  const actions = domainActions(domain);

  return [
    {
      filePath: 'app/(dashboard)/page.tsx',
      fileType: 'workflow',
      content: `const metrics = ${JSON.stringify(metrics, null, 2)};
const actions = ${JSON.stringify(actions, null, 2)};
const entities = ${JSON.stringify(entities.map((entity) => ({
  label: entity.namePlural,
  href: `/${entity.nameSlug}`,
  fields: entity.fields.filter((field) => !['id', 'createdAt', 'updatedAt', 'tenantId'].includes(field.name)).slice(0, 4).map((field) => field.name),
})), null, 2)};

export default function DashboardHomePage() {
  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-3">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-md border bg-background p-5">
            <p className="text-sm text-muted-foreground">{metric.description}</p>
            <h2 className="mt-2 text-2xl font-semibold">{metric.label}</h2>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-md border bg-background p-5">
          <h2 className="text-lg font-semibold">Operational workspace</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {entities.map((entity) => (
              <a key={entity.href} href={entity.href} className="rounded-md border p-4 hover:bg-muted/40">
                <p className="font-medium">{entity.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {entity.fields.length ? entity.fields.join(', ') : 'Core workflow records'}
                </p>
              </a>
            ))}
          </div>
        </div>

        <div className="rounded-md border bg-background p-5">
          <h2 className="text-lg font-semibold">Workflow actions</h2>
          <div className="mt-4 space-y-2">
            {actions.map((action) => (
              <button key={action} className="w-full rounded-md border px-3 py-2 text-left text-sm hover:bg-muted/40">
                {action}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
`,
    },
    {
      filePath: 'lib/domain-workflows.ts',
      fileType: 'workflow',
      content: `export const domain = '${domain}';
export const workflowActions = ${JSON.stringify(actions, null, 2)} as const;
export const workflowMetrics = ${JSON.stringify(metrics, null, 2)} as const;
`,
    },
  ];
};

export const workflowGenerator = {
  generate: generateWorkflowFiles,
};

export default workflowGenerator;
