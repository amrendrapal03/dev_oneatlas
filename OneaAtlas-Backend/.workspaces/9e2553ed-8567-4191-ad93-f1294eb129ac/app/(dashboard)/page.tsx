'use client';
export const dynamic = "force-dynamic";
export const revalidate = 0;

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

/**
 * PROJECT Domain Dashboard
 * Auto-generated with semantic intelligence
 */

const metrics = [
  {
    "label": "Open Tasks",
    "description": "Work items not yet completed"
  },
  {
    "label": "Blocked Items",
    "description": "Tasks requiring intervention"
  },
  {
    "label": "Due This Week",
    "description": "Upcoming delivery commitments"
  },
  {
    "label": "Team Velocity",
    "description": "Average completion rate"
  }
] as const;
const actions = [
  "Create task",
  "Start sprint",
  "Update status",
  "Assign work"
] as const;
const entityCards = [
  {
    "label": "Tasks",
    "href": "/tasks",
    "fields": [
      "title",
      "status",
      "assignee",
      "dueDate",
      "priority"
    ]
  },
  {
    "label": "Users",
    "href": "/users",
    "fields": [
      "Email",
      "Name"
    ]
  }
] as const;

export default function DashboardHomePage() {
  return (
    <div className="space-y-8">
      {/* Metrics Overview */}
      <section className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Key metrics and actions for project management</p>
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
            Manage core data models for project
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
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
            Common workflows for project operations
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {actions.map((action) => (
            <Button 
              key={action}
              variant="outline" 
              className="h-full justify-start flex-col items-start text-left whitespace-normal"
            >
              <span className="font-medium">{action}</span>
              <span className="text-xs text-muted-foreground mt-1">
                Execute workflow
              </span>
            </Button>
          ))}
        </div>
      </section>

      {/* Domain Workflows */}
      
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold">Workflows</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Domain-specific business processes
          </p>
        </div>

        <div className="grid gap-4">
          
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sprint Management</CardTitle>
              <CardDescription>Organize and track sprint cycles</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Create sprint
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Add task to sprint
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Start sprint
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Complete sprint
                </div>
                
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Task Management</CardTitle>
              <CardDescription>Create and manage individual work items</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Create task
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Assign owner
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Update status
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Add subtask
                </div>
                
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Progress Tracking</CardTitle>
              <CardDescription>Monitor project and team progress</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Log hours
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Update progress
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Report blocker
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Close task
                </div>
                
              </div>
            </CardContent>
          </Card>
          
        </div>
      </section>
      
    </div>
  );
}
