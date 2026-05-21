"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { getMockDashboard } from "@/lib/oneatlas/mock-data";

export default function DashboardHome() {
  const mock = getMockDashboard();
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <Badge variant="secondary">preview</Badge>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {mock.kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader>
              <CardTitle>{kpi.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{kpi.value}</div>
              <div className="text-sm text-muted-foreground">{kpi.subtext}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {mock.activity.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-lg border bg-background px-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{item.title}</div>
                  <div className="text-xs text-muted-foreground">{item.time}</div>
                </div>
                <Badge variant={item.variant}>{item.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent Records</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable columns={mock.table.columns} data={mock.table.data} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
