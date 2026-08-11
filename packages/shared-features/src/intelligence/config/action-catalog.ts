/**
 * TOOL ACTION SCHEMA
 * 
 * Defines the mapping of composite tools to their available UI actions.
 * Actions are now governed entirely by the Tool Registry (LLM function-calling).
 * This schema helps the UI know what actions exist for displaying in the Tool Actions viewer.
 */

export interface ToolActionConfig {
  label: string;
  isSystemDefault?: boolean;
  actions: string[];
  description: string;
}

export const TOOL_ACTION_SCHEMA: Record<string, ToolActionConfig> = {
  dom_interact: {
    label: 'DOM Interaction',
    isSystemDefault: true,
    description: 'Universal tools available to all agents for navigating and interacting with any page.',
    actions: ['click', 'fill', 'select', 'toggle', 'scroll', 'scan']
  },
  page_builder: {
    label: 'Advanced Page Builder',
    description: 'Tools for creating and connecting data, logic, and rich UI in the code editor.',
    actions: ['write_code', 'add_query', 'update_styles', 'read_context']
  },
  cms_builder: {
    label: 'CMS Page Builder',
    description: 'Tools for manipulating the block-based layout structure of a CMS page.',
    actions: ['add_block', 'update_block', 'reorder_blocks']
  },
  update_ui_state: {
    label: 'UI State Director',
    isSystemDefault: true,
    description: 'Universal tools to navigate the user or open platform modals.',
    actions: ['navigate', 'open_modal', 'show_toast']
  }
};

/**
 * Returns all actions available for a specific tool.
 */
export function getActionsForTool(toolName: string): string[] {
  return TOOL_ACTION_SCHEMA[toolName]?.actions || [];
}

/**
 * Validates if an action is supported by a tool.
 */
export function isActionSupportedByTool(toolName: string, actionName: string): boolean {
  return getActionsForTool(toolName).includes(actionName);
}
