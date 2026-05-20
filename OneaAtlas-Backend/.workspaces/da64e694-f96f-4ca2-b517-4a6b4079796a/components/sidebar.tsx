'use client';

import Link from 'next/link';

interface NavItem {
  label: string;
  href: string;
  icon: string;
}

interface SidebarProps {
  items: NavItem[];
}

export default function Sidebar({
  items,
}: SidebarProps) {
  return (
    <aside className="w-64 border-r bg-background">
      <div className="p-6 border-b">
        <h2 className="text-xl font-bold">
          OneAtlas
        </h2>
      </div>

      <nav className="p-4 space-y-2">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center rounded-lg px-3 py-2 text-sm hover:bg-muted"
          >
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
