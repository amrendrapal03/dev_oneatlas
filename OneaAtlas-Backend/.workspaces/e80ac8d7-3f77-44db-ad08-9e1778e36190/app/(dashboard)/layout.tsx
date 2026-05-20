import type { ReactNode } from 'react';

import Sidebar from '@/components/sidebar';

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <div className="flex min-h-screen">
      <Sidebar items={[
  {
    "label": "Users",
    "href": "/users",
    "icon": "Users"
  },
  {
    "label": "Todoitems",
    "href": "/todoitems",
    "icon": "CheckSquare"
  }
]} />

      <main className="flex-1 bg-muted/20">
        <header className="border-b px-6 py-4 bg-background">
          <h1 className="text-2xl font-bold">
            Create A Todo List
          </h1>
        </header>

        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
