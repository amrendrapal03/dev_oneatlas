export type ShellNavItem = { label: string; href: string; icon: string };

export function getShellConfig(): { appName: string; sidebarNav: ShellNavItem[] } {
  return {
    appName: "Task Management Dashboard",
    sidebarNav: [
  {
    "label": "Dashboard",
    "href": "/",
    "icon": "Layout"
  },
  {
    "label": "Workflows",
    "href": "/workflows",
    "icon": "CheckSquare"
  },
  {
    "label": "Users",
    "href": "/users",
    "icon": "Users"
  },
  {
    "label": "Tasks",
    "href": "/tasks",
    "icon": "CheckSquare"
  }
]
  };
}
