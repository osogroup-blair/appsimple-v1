import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, Badge, Button, Input, Textarea, Dialog, DialogContent, DialogHeader, DialogTitle, Label, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Switch, ScrollArea } from '@appsimple/ui';
import { Plus, Wrench, Search, Globe2, Cpu, Trash2, Edit2, Play, Zap } from 'lucide-react';
import { toast } from 'sonner';

export function ToolManagementPage() {
  const [tools, setTools] = useState<any[]>([]);
  const [connectors, setConnectors] = useState<any[]>([]);
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    displayName: '',
    description: '',
    toolType: 'HTTP_PROXY',
    connectorId: 'none',
    workflowId: 'none',
    httpMethod: 'POST',
    endpointPath: '',
    inputSchema: '{\n  "type": "object",\n  "properties": {}\n}',
    isMutation: false,
    isActive: true
  });

  const [testPayload, setTestPayload] = useState('{\n  \n}');
  const [testResult, setTestResult] = useState<any>(null);

  const fetchData = async () => {
    try {
      const [toolsRes, connRes, wfRes] = await Promise.all([
        fetch('/api/ai/tools'),
        fetch('/api/integrations'),
        fetch('/api/ai/workflows')
      ]);
      if (toolsRes.ok) setTools(await toolsRes.json());
      if (connRes.ok) setConnectors(await connRes.json());
      if (wfRes.ok) setWorkflows(await wfRes.json());
    } catch (e) {
      toast.error('Failed to load data.');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async () => {
    try {
      let parsedSchema = { type: 'object', properties: {} };
      try {
        parsedSchema = JSON.parse(formData.inputSchema);
      } catch (e) {
        toast.error("Invalid JSON Schema format.");
        return;
      }

      const payload = {
        ...formData,
        connectorId: formData.connectorId === 'none' ? null : formData.connectorId,
        workflowId: formData.workflowId === 'none' ? null : formData.workflowId,
        inputSchema: parsedSchema,
      };

      const url = editingId ? `/api/ai/tools/${editingId}` : '/api/ai/tools';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save tool');
      }

      toast.success(`Tool ${editingId ? 'updated' : 'created'} successfully!`);
      setIsDialogOpen(false);
      fetchData();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this tool?')) return;
    try {
      const res = await fetch(`/api/ai/tools/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Delete failed');
      }
      toast.success('Tool deleted');
      fetchData();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleTest = async () => {
    if (!editingId) return;
    try {
      setTestResult({ loading: true });
      let payload = {};
      try {
         payload = testPayload ? JSON.parse(testPayload) : {};
      } catch (e) {
         toast.error("Invalid test payload JSON.");
         setTestResult(null);
         return;
      }

      const res = await fetch(`/api/ai/tools/${editingId}/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testPayload: payload, environment: 'DEVELOPMENT' })
      });
      const data = await res.json();
      setTestResult(data);
    } catch (e: any) {
       setTestResult({ success: false, error: e.message });
    }
  };

  const openCreateDialog = () => {
    setEditingId(null);
    setFormData({
      name: '', displayName: '', description: '', toolType: 'HTTP_PROXY', connectorId: 'none',
      workflowId: 'none', httpMethod: 'POST', endpointPath: '', inputSchema: '{\n  "type": "object",\n  "properties": {}\n}',
      isMutation: false, isActive: true
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (tool: any) => {
    setEditingId(tool.id);
    setFormData({
      name: tool.name, 
      displayName: tool.displayName || tool.name, 
      description: tool.description || '', 
      toolType: tool.toolType || 'HTTP_PROXY', 
      connectorId: tool.connectorId || 'none',
      workflowId: tool.workflowId || 'none',
      httpMethod: tool.httpMethod || 'POST', 
      endpointPath: tool.endpointPath || '', 
      inputSchema: JSON.stringify(tool.inputSchema || { type: 'object', properties: {} }, null, 2),
      isMutation: !!tool.isMutation, 
      isActive: !!tool.isActive
    });
    setIsDialogOpen(true);
  };

  const openTestDialog = (tool: any) => {
    // Generate mock payload from schema
    let mockPayload: Record<string, any> = {};
    if (tool.inputSchema && tool.inputSchema.properties) {
       Object.keys(tool.inputSchema.properties).forEach(k => {
          mockPayload[k] = `test_${k}`;
       });
    }
    setTestPayload(JSON.stringify(mockPayload, null, 2));
    setEditingId(tool.id);
    setTestResult(null);
    setIsTestDialogOpen(true);
  };

  const filteredTools = tools.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.displayName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 border-b bg-card/50 backdrop-blur-sm z-10 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Wrench className="w-6 h-6 text-purple-500" />
            AI Tool Platform
          </h1>
          <p className="text-muted-foreground mt-1 max-w-3xl text-sm">
            Manage the capabilities available to AI Agents. Register internal system APIs or bridge external integrations securely into the intelligence layer.
          </p>
        </div>
        <Button onClick={openCreateDialog} className="bg-purple-600 hover:bg-purple-700 text-white">
          <Plus className="w-4 h-4 mr-2" />
          Create Tool
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-6 relative z-10 bg-zinc-950/20">
        <div className="w-full max-w-7xl mx-auto space-y-6">
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search tools..." 
              className="w-full h-10 pl-9 pr-4 rounded-md border border-input bg-background/60 text-sm ring-offset-background outline-none focus:ring-2 focus:ring-purple-500/50"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredTools.map(tool => (
              <Card key={tool.id} className="relative group bg-card/60 backdrop-blur-sm hover:border-purple-500/50 transition-all flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      {tool.isBuiltIn ? <Cpu className="w-5 h-5 text-blue-500" /> : tool.toolType === 'WORKFLOW' ? <Zap className="w-5 h-5 text-amber-500" /> : <Globe2 className="w-5 h-5 text-emerald-500" />}
                      <h3 className="font-semibold">{tool.displayName}</h3>
                    </div>
                    {!tool.isActive && <Badge variant="outline" className="text-red-500 border-red-500/20">Inactive</Badge>}
                    {tool.isActive && tool.isBuiltIn && <Badge variant="outline" className="text-blue-500 border-blue-500/20 bg-blue-500/10">System</Badge>}
                    {tool.isActive && !tool.isBuiltIn && tool.toolType === 'WORKFLOW' && <Badge variant="outline" className="text-amber-500 border-amber-500/20 bg-amber-500/10">Workflow</Badge>}
                    {tool.isActive && !tool.isBuiltIn && tool.toolType !== 'WORKFLOW' && <Badge variant="outline" className="text-emerald-500 border-emerald-500/20 bg-emerald-500/10">Custom</Badge>}
                  </div>
                </CardHeader>
                <CardContent className="pt-2 flex-1 flex flex-col">
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{tool.description || 'No description provided.'}</p>
                  <p className="text-xs font-mono text-muted-foreground/70 mb-4">{tool.name}</p>
                  
                  {tool.connector && (
                    <div className="mb-4 text-xs flex items-center gap-1.5 text-emerald-600/80 bg-emerald-500/5 py-1 px-2 rounded-md font-medium border border-emerald-500/10 w-fit">
                      <Globe2 className="w-3 h-3" />
                      {tool.connector.name}
                    </div>
                  )}

                  <div className="mt-auto flex justify-between items-center pt-3 border-t">
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => openEditDialog(tool)}>
                        <Edit2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                      {!tool.isBuiltIn && (
                        <Button variant="ghost" size="sm" className="h-8 px-2 hover:text-red-500 hover:bg-red-500/10" onClick={() => handleDelete(tool.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    {(!tool.isBuiltIn || tool.toolType === 'HTTP_PROXY') && (
                      <Button variant="outline" size="sm" className="h-8 text-xs font-semibold px-3" onClick={() => openTestDialog(tool)}>
                        <Play className="w-3.5 h-3.5 mr-1.5" /> Test
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* CREATE/EDIT DIALOG */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl bg-zinc-950 border-zinc-800">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit AI Tool" : "Register AI Tool"}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh] pr-4">
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tool Registration Name *</Label>
                  <Input 
                    value={formData.name} 
                    onChange={e => setFormData(p => ({...p, name: e.target.value}))} 
                    placeholder="e.g. create_stripe_customer"
                    className="font-mono text-sm"
                    disabled={!!formData.name && (tools.find(t=>t.id===editingId)?.isBuiltIn)}
                  />
                  <p className="text-[10px] text-muted-foreground">Unique identifier exposed to the Provider (e.g. OpenAI).</p>
                </div>
                <div className="space-y-2">
                  <Label>Display Name</Label>
                  <Input 
                    value={formData.displayName} 
                    onChange={e => setFormData(p => ({...p, displayName: e.target.value}))} 
                    placeholder="e.g. Create Stripe Customer"
                    disabled={tools.find(t=>t.id===editingId)?.isBuiltIn}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea 
                  value={formData.description} 
                  onChange={e => setFormData(p => ({...p, description: e.target.value}))} 
                  placeholder="Tell the LLM exactly when to use this and what it does..." 
                  rows={2}
                  disabled={tools.find(t=>t.id===editingId)?.isBuiltIn}
                />
              </div>

              {!tools.find(t=>t.id===editingId)?.isBuiltIn && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Tool Type *</Label>
                      <Select 
                        value={formData.toolType} 
                        onValueChange={v => setFormData(p => ({...p, toolType: v, connectorId: 'none', workflowId: 'none'}))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="HTTP_PROXY">HTTP Proxy / Connector</SelectItem>
                          <SelectItem value="WORKFLOW">AI Workflow</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-[10px] text-muted-foreground">
                        {formData.toolType === 'WORKFLOW' 
                          ? 'Tool will execute a pre-built AI Workflow DAG when invoked.'
                          : 'Tool will proxy an HTTP request to an external or internal endpoint.'}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Active</Label>
                      <div className="flex items-center gap-2 mt-2">
                        <Switch 
                          checked={formData.isActive} 
                          onCheckedChange={v => setFormData(p => ({...p, isActive: v}))}
                        />
                        <span className="text-sm text-muted-foreground">Enable Tool</span>
                      </div>
                    </div>
                  </div>

                  {formData.toolType === 'WORKFLOW' ? (
                    <>
                      <div className="space-y-2">
                        <Label>Linked Workflow *</Label>
                        <Select 
                          value={formData.workflowId} 
                          onValueChange={v => setFormData(p => ({...p, workflowId: v}))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select a Workflow..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— Select Workflow —</SelectItem>
                            {workflows.map((wf: any) => (
                              <SelectItem key={wf.id} value={wf.id}>
                                <div className="flex items-center gap-2">
                                  <Zap className="w-3 h-3 text-amber-500" />
                                  {wf.name} <span className="text-muted-foreground text-[10px] ml-1">({wf.status})</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="p-3 border border-amber-500/20 bg-amber-500/5 rounded-md">
                        <p className="text-xs text-amber-400/90">When an agent invokes this tool, the linked workflow will execute with the tool arguments passed as the trigger payload. The workflow&apos;s final context will be returned to the agent.</p>
                      </div>
                      <div className="space-y-2">
                        <Label>Input Schema (JSON Schema format)</Label>
                        <Textarea 
                          value={formData.inputSchema} 
                          onChange={e => setFormData(p => ({...p, inputSchema: e.target.value}))} 
                          className="font-mono text-xs text-emerald-400 bg-zinc-950" 
                          rows={6}
                        />
                        <p className="text-[10px] text-muted-foreground">Define the parameters the LLM should provide. These will be passed as the workflow trigger payload.</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Integration Connector</Label>
                          <Select 
                            value={formData.connectorId} 
                            onValueChange={v => setFormData(p => ({...p, connectorId: v}))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select Connector..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">None (Raw HTTP)</SelectItem>
                              {connectors.map((c: any) => (
                                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {formData.connectorId !== 'none' && (
                            <p className="text-[10px] text-emerald-500">Tool execution will naturally inherit Vault injection and firewall scopes logic handled by the connector setup.</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label>Mutation</Label>
                          <div className="flex items-center gap-2 mt-2">
                            <Switch 
                              checked={formData.isMutation} 
                              onCheckedChange={v => setFormData(p => ({...p, isMutation: v}))}
                            />
                            <span className="text-sm text-muted-foreground">Is Mutation</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>HTTP Method</Label>
                          <Select 
                            value={formData.httpMethod} 
                            onValueChange={v => setFormData(p => ({...p, httpMethod: v}))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="GET">GET</SelectItem>
                              <SelectItem value="POST">POST</SelectItem>
                              <SelectItem value="PUT">PUT</SelectItem>
                              <SelectItem value="DELETE">DELETE</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2 col-span-2">
                          <Label>Endpoint Path / URL</Label>
                          <Input 
                            value={formData.endpointPath} 
                            onChange={e => setFormData(p => ({...p, endpointPath: e.target.value}))} 
                            placeholder={formData.connectorId !== 'none' ? '/v1/customers' : 'https://api.example.com/v1/data'}
                            className="font-mono text-sm"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Input Schema (JSON Schema format)</Label>
                        <Textarea 
                          value={formData.inputSchema} 
                          onChange={e => setFormData(p => ({...p, inputSchema: e.target.value}))} 
                          className="font-mono text-xs text-emerald-400 bg-zinc-950" 
                          rows={6}
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {tools.find(t=>t.id===editingId)?.isBuiltIn && (
                 <div className="p-4 border border-blue-500/20 bg-blue-500/5 rounded-md mt-4">
                    <p className="text-sm text-blue-400 font-medium">Built-In Internal Tool</p>
                    <p className="text-xs text-muted-foreground mt-1">This tool's execution parameters and endpoints are handled exclusively by the core internal router framework.</p>
                    <div className="flex items-center gap-2 mt-4 border-t border-border/50 pt-4">
                      <Switch 
                        checked={formData.isActive} 
                        onCheckedChange={v => setFormData(p => ({...p, isActive: v}))}
                      />
                      <span className="text-sm text-muted-foreground">Tool is Active</span>
                    </div>
                 </div>
              )}
            </div>
          </ScrollArea>
          <div className="flex justify-end pt-4 border-t">
             <Button variant="ghost" onClick={() => setIsDialogOpen(false)} className="mr-2">Cancel</Button>
             <Button onClick={handleSave} className="bg-purple-600 hover:bg-purple-700">Save Tool</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* TEST DIALOG */}
      <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
        <DialogContent className="max-w-2xl bg-zinc-950 border-zinc-800">
          <DialogHeader>
            <DialogTitle>Test Connector HTTP Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
             <div className="space-y-2">
                <Label>Simulated Payload Argument Data (from LLM)</Label>
                <Textarea 
                  value={testPayload}
                  onChange={e => setTestPayload(e.target.value)}
                  className="font-mono text-xs text-emerald-400 bg-zinc-950 h-32"
                />
             </div>
             
             {testResult && (
               <div className="mt-4 border rounded-md p-4 bg-background/50 overflow-hidden">
                  <h4 className="text-sm font-semibold mb-2">Execution Result</h4>
                  {testResult.loading ? (
                    <div className="text-muted-foreground text-sm animate-pulse">Running test...</div>
                  ) : (
                    <>
                      <div className="flex gap-4 mb-2">
                        <Badge variant="outline" className={testResult.success ? 'text-green-500' : 'text-red-500'}>
                           Status: {testResult.statusCode || (testResult.success ? 'OK' : 'ERR')}
                        </Badge>
                        <Badge variant="outline">{testResult.latencyMs}ms latency</Badge>
                      </div>
                      <ScrollArea className="h-48 border border-border/50 rounded-md bg-zinc-950/80 p-2">
                        <pre className="text-[10px] text-zinc-300 font-mono">
                           {JSON.stringify(testResult.data || testResult.error, null, 2)}
                        </pre>
                      </ScrollArea>
                    </>
                  )}
               </div>
             )}
          </div>
          <div className="flex justify-end pt-4 border-t">
             <Button variant="ghost" onClick={() => setIsTestDialogOpen(false)} className="mr-2">Close</Button>
             <Button onClick={handleTest} className="bg-emerald-600 hover:bg-emerald-700">
                <Play className="w-4 h-4 mr-2" />
                Run Test
             </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
