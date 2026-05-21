export type ShellNavItem = { label: string; href: string; icon: string };

export function getShellConfig(): { appName: string; sidebarNav: ShellNavItem[] } {
  return {
    appName: "Health Care Crm",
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
    "label": "Patients",
    "href": "/patients",
    "icon": "Circle"
  },
  {
    "label": "Providers",
    "href": "/providers",
    "icon": "Circle"
  }
]
  };
}
