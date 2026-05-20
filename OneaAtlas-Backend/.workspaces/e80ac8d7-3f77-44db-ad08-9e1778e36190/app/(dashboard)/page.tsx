'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

/**
 * INVENTORY Domain Dashboard
 * Auto-generated with semantic intelligence
 */

const metrics = [
  {
    "label": "Low Stock Items",
    "description": "Products at or below reorder point"
  },
  {
    "label": "Warehouse Transfers",
    "description": "Open transfer workflows"
  },
  {
    "label": "Reorder Queue",
    "description": "Purchase actions ready for review"
  },
  {
    "label": "Total Inventory Value",
    "description": "Overall stock value"
  }
] as const;
const actions = [
  "Create reorder",
  "Transfer stock",
  "Review low stock",
  "Add product"
] as const;
const entityCards = [
  {
    "label": "Users",
    "href": "/users",
    "fields": [
      "Email",
      "Name"
    ]
  },
  {
    "label": "Todoitems",
    "href": "/todoitems",
    "fields": [
      "Title",
      "Description",
      "Date",
      "Is Completed"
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
          <p className="text-muted-foreground mt-1">Key metrics and actions for inventory management</p>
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
            Manage core data models for inventory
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
            Common workflows for inventory operations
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
              <CardTitle className="text-base">Stock Management</CardTitle>
              <CardDescription>Monitor and manage inventory levels</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Add stock
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Remove stock
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Adjust count
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Check reorder
                </div>
                
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reorder Processing</CardTitle>
              <CardDescription>Handle low stock notifications and purchasing</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Create reorder
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Approve purchase
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Receive goods
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Process invoice
                </div>
                
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Warehouse Operations</CardTitle>
              <CardDescription>Manage warehouse transfers and locations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Create transfer
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Move stock
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Scan barcode
                </div>
                
                <div className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  Close transfer
                </div>
                
              </div>
            </CardContent>
          </Card>
          
        </div>
      </section>
      
    </div>
  );
}
