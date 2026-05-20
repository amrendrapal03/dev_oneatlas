/**
 * Domain Workflows Configuration
 * Auto-generated for PROJECT domain
 */

export const domainConfig = {
  name: 'project',
  displayName: 'Project',
} as const;

export const workflowActions = [
  "Create task",
  "Start sprint",
  "Update status",
  "Assign work"
] as const;

export const workflowMetrics = [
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

export const workflowDefinitions = [
  {
    "name": "Sprint Management",
    "description": "Organize and track sprint cycles",
    "steps": [
      "Create sprint",
      "Add task to sprint",
      "Start sprint",
      "Complete sprint"
    ]
  },
  {
    "name": "Task Management",
    "description": "Create and manage individual work items",
    "steps": [
      "Create task",
      "Assign owner",
      "Update status",
      "Add subtask"
    ]
  },
  {
    "name": "Progress Tracking",
    "description": "Monitor project and team progress",
    "steps": [
      "Log hours",
      "Update progress",
      "Report blocker",
      "Close task"
    ]
  }
];

/**
 * Get action context
 */
export function getActionContext(action: string) {
  return {
    name: action,
    domain: 'project',
    timestamp: new Date().toISOString(),
  };
}

/**
 * Validate domain action
 */
export function isValidAction(action: string): action is typeof workflowActions[number] {
  return workflowActions.includes(action as typeof workflowActions[number]);
}
