export type ShellNavItem = { label: string; href: string; icon: string };

export function getShellConfig(): { appName: string; sidebarNav: ShellNavItem[] } {
  return {
    appName: "Create A Todo List",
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
    "label": "Todoitems",
    "href": "/todoitems",
    "icon": "CheckSquare"
  }
]
  };
}
