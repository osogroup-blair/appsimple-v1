import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useConnections, 
  useCreateConnection, 
  useDeleteConnection, 
  useTestConnection,
  useUpdateConnection
} from "../../settings/api/connections";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Input,
  Badge,
} from "@appsimple/ui";
import { Database, Plus, Trash2, CheckCircle2, AlertCircle, RefreshCw, Layers } from "lucide-react";

const connectionSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  engine: z.enum(["postgres", "mysql", "mongodb"]),
  connectionUrl: z.string().url("Must be a valid connection URL"),
  isActive: z.boolean().default(true),
});



export function DataSourcesPage() {
  const { data: connections, isLoading } = useConnections();
  const createMutation = useCreateConnection();
  const deleteMutation = useDeleteConnection();
  const testMutation = useTestConnection();
  const updateMutation = useUpdateConnection();

  const [isAdding, setIsAdding] = useState(false);
  const [testStatus, setTestStatus] = useState<"idle" | "success" | "error">("idle");
  const [testMessage, setTestMessage] = useState("");

  const form = useForm<any>({
    resolver: zodResolver(connectionSchema),
    defaultValues: {
      engine: "postgres",
      isActive: true,
      name: "",
      connectionUrl: "",
    },
  });

  const onSubmit = async (data: any) => {
    try {
      await createMutation.mutateAsync(data);
      setIsAdding(false);
      form.reset();
      setTestStatus("idle");
      setTestMessage("");
    } catch (e: any) {
      setTestStatus("error");
      setTestMessage(e.message);
    }
  };

  const handleTest = async () => {
    const url = form.getValues("connectionUrl");
    if (!url) {
      setTestStatus("error");
      setTestMessage("Connection URL is required to test.");
      return;
    }
    try {
      setTestStatus("idle");
      await testMutation.mutateAsync(url);
      setTestStatus("success");
      setTestMessage("Connection successful!");
    } catch (e: any) {
      setTestStatus("error");
      setTestMessage(e.message);
    }
  };

  return (
    <div className="flex flex-col h-full bg-background relative overflow-hidden" data-testid="page-data-sources">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 border-b bg-card/50 backdrop-blur-sm z-10 shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-500" />
            Storage Databases
          </h1>
          <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
            Manage your physical database nodes (Federated Storage). Connect standard PostgreSQL, MySQL, or MongoDB clusters to dynamically map raw schemas into the Data Object graph.
          </p>
        </div>
        {!isAdding && (
          <Button onClick={() => setIsAdding(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm" data-testid="btn-add-data-node">
            <Plus className="w-4 h-4 mr-2" /> Add Data Node
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-6 relative z-10 bg-zinc-950/10">
        <div className="max-w-4xl mx-auto space-y-6">
          
          {isAdding && (
            <Card className="border-indigo-500/30 border-2 shadow-lg animate-in fade-in slide-in-from-top-4">
              <CardHeader>
                <CardTitle>Configure Storage Node</CardTitle>
                <CardDescription>Bind a new external database securely into your environment.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-data-source">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Internal Alias</label>
                      <Input data-testid="input-ds-name" placeholder="e.g. Primary ERP Cluster" {...form.register("name")} />
                      {form.formState.errors.name && <p className="text-xs text-red-500">{form.formState.errors.name.message as string}</p>}
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">DBMS Engine</label>
                      <select 
                        data-testid="select-ds-engine"
                        {...form.register("engine")}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <option value="postgres">PostgreSQL</option>
                        <option value="mysql">MySQL</option>
                        <option value="mongodb">MongoDB</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Connection URI Strip</label>
                    <Input data-testid="input-ds-url" placeholder="postgresql://user:pass@host:5432/db" type="password" {...form.register("connectionUrl")} />
                    <p className="text-xs text-muted-foreground">Credentials are securely extracted and vaulted automatically prior to connection.</p>
                  </div>

                  {testStatus !== "idle" && (
                    <div className={`p-3 rounded-md flex items-center gap-2 text-sm ${testStatus === 'success' ? 'bg-green-500/10 text-green-600 border border-green-500/20' : 'bg-red-500/10 text-red-600 border border-red-500/20'}`}>
                      {testStatus === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      {testMessage}
                    </div>
                  )}

                  <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
                    <Button type="button" variant="ghost" onClick={() => setIsAdding(false)}>Cancel</Button>
                    <Button type="button" variant="secondary" onClick={handleTest} disabled={testMutation.isPending} data-testid="btn-test-connection">
                      {testMutation.isPending ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : null}
                      Test Connection
                    </Button>
                    <Button type="submit" disabled={createMutation.isPending || testStatus === "error"} className="bg-indigo-600 hover:bg-indigo-700" data-testid="btn-save-connection">
                      Save Node
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4" data-testid="list-data-sources" data-state={isLoading ? "loading" : "ready"}>
            {isLoading ? (
              <div className="h-32 flex items-center justify-center rounded-xl border border-dashed border-border"><RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : connections?.length === 0 && !isAdding ? (
               <div className="h-48 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/40 text-center space-y-3">
                 <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center">
                   <Database className="w-6 h-6 text-indigo-500" />
                 </div>
                 <div>
                   <h3 className="text-lg font-semibold">No Nodes Bound</h3>
                   <p className="text-muted-foreground text-sm max-w-sm">You haven't attached any external databases to this logical tenant yet.</p>
                 </div>
               </div>
            ) : (
              connections?.map((conn) => (
                <Card key={conn.id} className="group shadow-sm hover:shadow-md transition-all bg-card/60 backdrop-blur-sm border-border/50">
                  <div className="flex items-center justify-between p-5">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl border shadow-inner ${conn.isActive ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-muted border-border'}`}>
                        <Database className={`w-6 h-6 ${conn.isActive ? 'text-indigo-500' : 'text-muted-foreground'}`} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                          {conn.name}
                          <Badge variant="outline" className={conn.isActive ? "text-green-500 border-green-500/30 bg-green-500/10" : "text-muted-foreground"}>
                            {conn.isActive ? "Active Proxy" : "Offline"}
                          </Badge>
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1 font-mono">{conn.engine.toUpperCase()} BOUNDARY</p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                       <Button 
                         data-testid={`btn-toggle-ds-${conn.id}`}
                         variant="outline" 
                         size="sm"
                         onClick={() => updateMutation.mutate({ id: conn.id, data: { isActive: !conn.isActive } })}
                       >
                         {conn.isActive ? "Pause" : "Resume"}
                       </Button>
                       <Button 
                         data-testid={`btn-delete-ds-${conn.id}`}
                         variant="ghost" 
                         size="sm" 
                         className="text-red-500 hover:bg-red-500/10 hover:text-red-600"
                         onClick={() => {
                           if(confirm("Are you sure you want to decouple this database? Associated Data Objects will lose their underlying schema mounts!")) {
                             deleteMutation.mutate(conn.id);
                           }
                         }}
                       >
                         <Trash2 className="w-4 h-4" />
                       </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
}
