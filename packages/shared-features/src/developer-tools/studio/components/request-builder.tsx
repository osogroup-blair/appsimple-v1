import { useState } from "react";
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Tabs, TabsList, TabsTrigger, TabsContent, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@appsimple/ui";
import { Play, Trash2, Save } from "lucide-react";
import { useStudioStore } from "../store/studio-store";
import type { KeyValueParam } from "../store/studio-store";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export function RequestBuilder() {
  const store = useStudioStore();
  const [activeTab, setActiveTab] = useState("params");

  const [isSaveRequestOpen, setIsSaveRequestOpen] = useState(false);
  const [newRequestName, setNewRequestName] = useState("");
  const [targetCollectionId, setTargetCollectionId] = useState("");

  const buildKeyValueEditor = (
    items: KeyValueParam[],
    onChange: (items: KeyValueParam[]) => void,
    placeholderKey: string,
    placeholderVal: string
  ) => {
    return (
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={item.id} className="flex items-center gap-2 group">
            <input 
              type="checkbox" 
              checked={item.enabled}
              onChange={(e) => {
                const newItems = [...items];
                newItems[index].enabled = e.target.checked;
                onChange(newItems);
              }}
              className="mt-1"
            />
            <Input 
              placeholder={placeholderKey} 
              value={item.key}
              onChange={(e) => {
                const newItems = [...items];
                newItems[index].key = e.target.value;
                // Auto-add new row if we're typing in the last one
                if (index === items.length - 1 && e.target.value.length > 0) {
                  newItems.push({ id: Math.random().toString(), key: '', value: '', enabled: true });
                }
                onChange(newItems);
              }}
              className="flex-1 h-8 bg-background font-mono text-xs"
            />
            <Input 
              placeholder={placeholderVal} 
              value={item.value}
              onChange={(e) => {
                const newItems = [...items];
                newItems[index].value = e.target.value;
                onChange(newItems);
              }}
              className="flex-1 h-8 bg-background font-mono text-xs"
            />
            <Button
              variant="ghost"
              size="icon"
              className="w-8 h-8 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
              onClick={() => {
                const newItems = items.filter((_, i) => i !== index);
                if (newItems.length === 0) newItems.push({ id: Math.random().toString(), key: '', value: '', enabled: true });
                onChange(newItems);
              }}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-background min-h-0 min-w-0 border-r relative">
      <div className="p-4 border-b flex items-center gap-3 bg-card shadow-sm z-10">
        <div className="w-[120px]">
          <Select value={store.method} onValueChange={(v) => store.setRequestProps({ method: v })}>
            <SelectTrigger className="font-mono font-bold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {METHODS.map(m => (
                <SelectItem key={m} value={m} className="font-mono">{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <Input 
          value={store.url} 
          onChange={(e) => store.setRequestProps({ url: e.target.value })} 
          placeholder="https://api.example.com/v1/users" 
          className="flex-1 font-mono placeholder:text-muted-foreground/50 shadow-inner" 
          onKeyDown={(e) => { if (e.key === 'Enter') store.execute(); }}
        />

        <Dialog open={isSaveRequestOpen} onOpenChange={setIsSaveRequestOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="gap-2 text-muted-foreground shadow-sm px-3" title="Save Request">
              <Save className="w-4 h-4" /> Save
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Save Request</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4 text-sm text-left">
              <div>
                <label className="font-semibold text-muted-foreground mb-1 block">Request Name</label>
                <Input value={newRequestName} onChange={e => setNewRequestName(e.target.value)} placeholder="e.g. Fetch Users" />
              </div>
              <div>
                <label className="font-semibold text-muted-foreground mb-1 block">Collection</label>
                <select 
                  className="w-full h-10 border rounded-md px-3 bg-background"
                  value={targetCollectionId}
                  onChange={e => setTargetCollectionId(e.target.value)}
                >
                  <option value="" disabled>Select a Collection...</option>
                  {store.collections.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold" onClick={() => {
                if (targetCollectionId && newRequestName) {
                  store.saveRequest(targetCollectionId, newRequestName);
                  setIsSaveRequestOpen(false);
                }
              }}>Confirm Save</Button>
            </div>
          </DialogContent>
        </Dialog>

        <Button 
          onClick={store.execute} 
          disabled={store.isExecuting} 
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold tracking-tight shadow-md flex items-center gap-2 min-w-[120px]"
        >
          {store.isExecuting ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
          {store.isExecuting ? 'Sending...' : 'Execute'}
        </Button>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col p-4 bg-muted/10">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
          <TabsList className="w-fit mb-4 bg-muted/50 border shadow-sm">
            <TabsTrigger value="params" className="data-[state=active]:bg-background">Params</TabsTrigger>
            <TabsTrigger value="headers" className="data-[state=active]:bg-background relative">
              Headers
              {store.headers.filter(h => h.key && h.enabled).length > 0 && (
                <span className="absolute -top-1 -right-2 bg-blue-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {store.headers.filter(h => h.key && h.enabled).length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="body" className="data-[state=active]:bg-background">Body</TabsTrigger>
            <TabsTrigger value="auth" className="data-[state=active]:bg-background">Authorization</TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto bg-card border rounded-lg shadow-sm">
            <TabsContent value="params" className="h-full m-0 p-4">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">Query Parameters</div>
              {buildKeyValueEditor(store.queryParams, store.setQueryParams, "Query Key", "Value")}
            </TabsContent>

            <TabsContent value="headers" className="h-full m-0 p-4">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">HTTP Headers</div>
              {buildKeyValueEditor(store.headers, store.setHeaders, "Header Name", "Value")}
            </TabsContent>

            <TabsContent value="body" className="h-full m-0 p-0 flex flex-col">
              <div className="p-3 border-b flex items-center gap-4 bg-muted/30">
                <Select defaultValue="raw">
                  <SelectTrigger className="w-[120px] h-7 text-xs font-mono bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">none</SelectItem>
                    <SelectItem value="form">form-data</SelectItem>
                    <SelectItem value="raw">raw (JSON)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <textarea 
                value={store.body}
                onChange={(e) => store.setRequestProps({ body: e.target.value })}
                className="flex-1 w-full bg-background text-foreground font-mono text-[13px] p-4 resize-none focus:outline-none"
                placeholder="Enter raw JSON body..."
                spellCheck={false}
              />
            </TabsContent>

            <TabsContent value="auth" className="h-full m-0 p-4 flex items-center justify-center text-muted-foreground text-sm">
              Authorization architectures will populate global Header hierarchies securely.
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
