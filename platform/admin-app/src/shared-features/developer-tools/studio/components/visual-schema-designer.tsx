import { useState } from 'react';
import { Card, CardContent, Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Badge } from '@appsimple/ui';
import { Plus, Trash2, ArrowUp, ArrowDown, ArrowRight, ArrowLeft, Braces } from 'lucide-react';

interface SchemaNode {
  id: string;
  key: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  depth: number;
}

export function VisualSchemaDesigner() {
  const [nodes, setNodes] = useState<SchemaNode[]>([
    { id: '1', key: 'id', type: 'string', depth: 0 },
    { id: '2', key: 'fullName', type: 'string', depth: 0 },
    { id: '3', key: 'metadata', type: 'object', depth: 0 },
    { id: '4', key: 'lastLoginIP', type: 'string', depth: 1 },
    { id: '5', key: 'roles', type: 'array', depth: 0 }
  ]);

  const addNode = () => {
    setNodes([...nodes, { id: crypto.randomUUID(), key: 'newField', type: 'string', depth: 0 }]);
  };

  const removeNode = (id: string) => {
    setNodes(nodes.filter(n => n.id !== id));
  };

  const updateNode = (id: string, updates: Partial<SchemaNode>) => {
    setNodes(nodes.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const moveNode = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index > 0) {
      const newNodes = [...nodes];
      [newNodes[index - 1], newNodes[index]] = [newNodes[index], newNodes[index - 1]];
      setNodes(newNodes);
    } else if (direction === 'down' && index < nodes.length - 1) {
      const newNodes = [...nodes];
      [newNodes[index + 1], newNodes[index]] = [newNodes[index], newNodes[index + 1]];
      setNodes(newNodes);
    }
  };

  // Convert flat nodes to nested Object representation
  const generateJsonSchema = () => {
    const root: Record<string, any> = {};
    const path: Record<string, any>[] = [root];
    
    nodes.forEach((node) => {
      // Ensure path matches current depth safely
      while (path.length - 1 > node.depth) {
        path.pop(); 
      }
      
      const currentParent = path[path.length - 1];
      
      if (node.type === 'object') {
        currentParent[node.key] = {};
        path.push(currentParent[node.key]);
      } else if (node.type === 'array') {
         currentParent[node.key] = ["..."];
      } else {
         currentParent[node.key] = `<${node.type}>`;
      }
    });
    
    return JSON.stringify(root, null, 2);
  };

  return (
    <div className="grid grid-cols-12 gap-6 p-4">
      {/* Visual Editor Pane */}
      <div className="col-span-8 flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Visual Payload Designer</h2>
            <p className="text-sm text-muted-foreground">Construct App Features payloads without writing JSON.</p>
          </div>
          <Button onClick={addNode} className="gap-2">
             <Plus className="h-4 w-4" /> Add Field
          </Button>
        </div>

        <div className="flex flex-col gap-2 mt-4 bg-zinc-950 p-6 rounded-xl border border-zinc-800 shadow-2xl">
          {nodes.map((node, index) => (
            <div 
              key={node.id} 
              className="flex items-center gap-2 p-2 rounded-lg bg-zinc-900 border border-zinc-800 transition-all hover:border-blue-500/50"
              style={{ marginLeft: `${node.depth * 2}rem` }}
            >
              {/* Hierarchy Controls */}
              <div className="flex flex-col pr-2 border-r border-zinc-700">
                 <button onClick={() => updateNode(node.id, { depth: Math.max(0, node.depth - 1) })} className="hover:text-blue-400 p-0.5"><ArrowLeft className="h-3 w-3" /></button>
                 <button onClick={() => updateNode(node.id, { depth: node.depth + 1 })} className="hover:text-blue-400 p-0.5"><ArrowRight className="h-3 w-3" /></button>
              </div>

              {/* Sorting Controls */}
              <div className="flex flex-col pr-2 gap-1 border-r border-zinc-700">
                <button onClick={() => moveNode(index, 'up')} className="hover:text-blue-400 disabled:opacity-30" disabled={index === 0}><ArrowUp className="h-3 w-3"/></button>
                <button onClick={() => moveNode(index, 'down')} className="hover:text-blue-400 disabled:opacity-30" disabled={index === nodes.length - 1}><ArrowDown className="h-3 w-3"/></button>
              </div>

              <div className="flex-1 flex items-center gap-3 pl-2">
                 <Input 
                   value={node.key} 
                   onChange={(e) => updateNode(node.id, { key: e.target.value })} 
                   className="font-mono text-sm border-zinc-700 bg-zinc-950/50 w-48"
                   placeholder="field_key"
                 />
                 
                 <Select value={node.type} onValueChange={(val: any) => updateNode(node.id, { type: val })}>
                    <SelectTrigger className="w-32 border-zinc-700 bg-zinc-950/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="string">String</SelectItem>
                      <SelectItem value="number">Number</SelectItem>
                      <SelectItem value="boolean">Boolean</SelectItem>
                      <SelectItem value="object">Object</SelectItem>
                      <SelectItem value="array">Array</SelectItem>
                    </SelectContent>
                 </Select>
                 
                 {node.type === 'object' && <Badge variant="outline" className="border-emerald-500/30 text-emerald-400"><Braces className="h-3 w-3 mr-1" /> Nested</Badge>}
              </div>

              <Button variant="ghost" size="icon" onClick={() => removeNode(node.id)} className="text-red-400 hover:text-red-300 hover:bg-red-400/10">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {nodes.length === 0 && (
            <div className="py-12 text-center text-zinc-500 border-2 border-dashed border-zinc-800 rounded-lg">
                Drag and drop fields to design the API Data Contract.
            </div>
          )}
        </div>
      </div>

      {/* JSON Output Viewer Pane */}
      <div className="col-span-4 pl-4 border-l border-zinc-800">
        <h3 className="text-lg font-semibold mb-4 text-emerald-400 flex items-center gap-2">
          Compile Target
        </h3>
        <Card className="bg-zinc-950 border-zinc-800">
          <CardContent className="p-0">
             <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto">
               {generateJsonSchema()}
             </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
