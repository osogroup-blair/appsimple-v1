export interface BuilderRuntimeAction {
  id: string;
  label: string;
  description: string;
  payloadSchema?: Record<string, string>;
}

export const BUILDER_RUNTIME_ACTIONS: BuilderRuntimeAction[] = [
  {
    id: 'trigger_workflow',
    label: 'Trigger Workflow',
    description: 'Executes a registered AI workflow',
    payloadSchema: { workflowId: 'string', payload: 'object?' },
  },
  {
    id: 'create_record',
    label: 'Create Record',
    description: 'Creates a new API Gateway database record',
    payloadSchema: { model: 'string', data: 'object' },
  },
  {
    id: 'update_record',
    label: 'Update Record',
    description: 'Updates an existing API Gateway record',
    payloadSchema: { model: 'string', id: 'string', data: 'object' },
  },
  {
    id: 'delete_record',
    label: 'Delete Record',
    description: 'Deletes a record from the database',
    payloadSchema: { model: 'string', id: 'string' },
  },
  {
    id: 'fetch_data',
    label: 'Fetch Data',
    description: 'Queries data dynamically from the API Gateway',
    payloadSchema: { model: 'string', query: 'object?' },
  },
  {
    id: 'show_toast',
    label: 'Show Toast',
    description: 'Displays a notification toast to the user',
    payloadSchema: { message: 'string', type: 'string?' },
  },
  {
    id: 'navigate',
    label: 'Navigate',
    description: 'Navigates the user to a different route',
    payloadSchema: { path: 'string' },
  },
];
