import type { AppUnderstanding } from '../../shared/types/app-understanding.types';
import type {
  EntitySchema,
  GeneratedFile,
} from '../../shared/types/generation.types';
import { workflowInference } from '../shared/workflow-inference';
import { uxCopy } from '../shared/ux-copy.helper';

/**
 * Generate domain-aware workflow and dashboard files
 */
export const generateWorkflowFiles = (
  understanding: AppUnderstanding,
  entities: EntitySchema[],
): GeneratedFile[] => {
  const domain = workflowInference.inferDomain(understanding);
  const metrics = workflowInference.getDashboardMetrics(domain);
  const actions = workflowInference.getDashboardActions(domain);
  const workflows = workflowInference.generateDomainWorkflows(domain);

  // Map entities to domain-specific card fields
  const entityCards = entities.map((entity) => {
    const fields = workflowInference.getEntityCardFields(entity.name, domain);
    const displayFields = fields && fields.length > 0
      ? fields
      : entity.fields
          .filter((f) => !['id', 'createdAt', 'updatedAt', 'tenantId'].includes(f.name))
          .slice(0, 4)
          .map((f) => f.label || f.name);

    return {
      label: entity.namePlural,
      href: `/${entity.nameSlug}`,
      fields: displayFields,
    };
  });

  // Create semantic dashboard
  const dashboardContent = `'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

/**
 * ${domain.toUpperCase()} Domain Dashboard
 * Auto-generated with semantic intelligence
 */

const metrics = ${JSON.stringify(metrics, null, 2)} as const;
const actions = ${JSON.stringify(actions, null, 2)} as const;
const entityCards = ${JSON.stringify(entityCards, null, 2)} as const;

export default function DashboardHomePage() {
  return (
    <div className="space-y-8">
      {/* Metrics Overview */}
      <section className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Key metrics and actions for ${domain} management</p>
        </div>
        
        <div className="grid gap-4 md:grid-cols-3">
          {metrics.map((metric) => (
            <Card key={metric.label}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {metric.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">—</div>
                <p className="text-xs text-muted-foreground mt-2">
                  {metric.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Entity Management */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">Operational Records</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage core data models for ${domain}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-${Math.min(3, entityCards.length)}">
          {entityCards.map((entity) => (
            <Link key={entity.href} href={entity.href}>
              <Card className="h-full hover:bg-muted/50 transition-colors cursor-pointer">
                <CardHeader>
                  <CardTitle className="text-base">{entity.label}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {entity.fields && entity.fields.length > 0 && (
                    <div className="space-y-1">
                      {entity.fields.slice(0, 3).map((field) => (
                        <p key={field} className="text-xs text-muted-foreground truncate">
                          • {field}
                        </p>
                      ))}
                    </div>
                  )}
                  <Button variant="outline" size="sm" className="w-full">
                    View Records
                    <ArrowRight className="w-3 h-3 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">Quick Actions</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Common workflows for ${domain} operations
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-${Math.min(4, actions.length)}">
          {actions.map((action) => (
            <Button 
              key={action}
              variant="outline" 
              className="h-full justify-start flex-col items-start text-left whitespace-normal"
            >
              <span className="font-medium">{action}</span>
              <span className="text-xs text-muted-foreground mt-1">
                Execute ${action.toLowerCase()} workflow
              </span>
            </Button>
          ))}
        </div>
      </section>

      {/* Domain Workflows */}
      ${workflows.length > 0 ? `
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">Workflows</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Domain-specific business processes
          </p>
        </div>

        <div className="grid gap-4">
          ${workflows.map((wf) => `
          <Card>
            <CardHeader>
              <CardTitle className="text-base">${wf.name}</CardTitle>
              <CardDescription>${wf.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                ${wf.steps.map((step) => `
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  ${step}
                </div>
                `).join('')}
              </div>
            </CardContent>
          </Card>
          `).join('')}
        </div>
      </section>
      ` : ''}
    </div>
  );
}
`;

  return [
    {
      filePath: 'app/(dashboard)/page.tsx',
      fileType: 'workflow',
      content: dashboardContent,
    },
    {
      filePath: 'lib/domain-workflows.ts',
      fileType: 'workflow',
      content: `/**
 * Domain Workflows Configuration
 * Auto-generated for ${domain.toUpperCase()} domain
 */

export const domainConfig = {
  name: '${domain}',
  displayName: '${uxCopy.toTitleCase(domain)}',
} as const;

export const workflowActions = ${JSON.stringify(actions, null, 2)} as const;

export const workflowMetrics = ${JSON.stringify(metrics, null, 2)} as const;

export const workflowDefinitions = ${JSON.stringify(workflows, null, 2)};

/**
 * Get action context
 */
export function getActionContext(action: string) {
  return {
    name: action,
    domain: '${domain}',
    timestamp: new Date().toISOString(),
  };
}

/**
 * Validate domain action
 */
export function isValidAction(action: string): action is typeof workflowActions[number] {
  return workflowActions.includes(action as typeof workflowActions[number]);
}
`,
    },
  ];
};

export const workflowGenerator = {
  generate: generateWorkflowFiles,
};

export default workflowGenerator;
