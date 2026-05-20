/**
 * Domain Workflows Configuration
 * Auto-generated for INVENTORY domain
 */

export const domainConfig = {
  name: 'inventory',
  displayName: 'Inventory',
} as const;

export const workflowActions = [
  "Create reorder",
  "Transfer stock",
  "Review low stock",
  "Add product"
] as const;

export const workflowMetrics = [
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

export const workflowDefinitions = [
  {
    "name": "Stock Management",
    "description": "Monitor and manage inventory levels",
    "steps": [
      "Add stock",
      "Remove stock",
      "Adjust count",
      "Check reorder"
    ]
  },
  {
    "name": "Reorder Processing",
    "description": "Handle low stock notifications and purchasing",
    "steps": [
      "Create reorder",
      "Approve purchase",
      "Receive goods",
      "Process invoice"
    ]
  },
  {
    "name": "Warehouse Operations",
    "description": "Manage warehouse transfers and locations",
    "steps": [
      "Create transfer",
      "Move stock",
      "Scan barcode",
      "Close transfer"
    ]
  }
];

/**
 * Get action context
 */
export function getActionContext(action: string) {
  return {
    name: action,
    domain: 'inventory',
    timestamp: new Date().toISOString(),
  };
}

/**
 * Validate domain action
 */
export function isValidAction(action: string): action is typeof workflowActions[number] {
  return workflowActions.includes(action as typeof workflowActions[number]);
}
