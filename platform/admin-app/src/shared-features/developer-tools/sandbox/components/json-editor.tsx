import { useState } from "react";
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Input,
  Label,
  Switch
} from "@appsimple/ui";
import { Braces, Code, Type, Hash, AlignLeft, ToggleLeft } from "lucide-react";

type JsonValue = string | number | boolean | null | JsonNode | JsonArray;
type JsonNode = { [key: string]: JsonValue };
type JsonArray = JsonValue[];

interface JsonEditorProps {
  data: JsonNode;
  onChange?: (updatedData: JsonNode) => void;
  rootName?: string;
  depth?: number;
  maxDepth?: number;
}

function getValueTypeIcon(value: JsonValue) {
  if (value === null) return <Code className="h-3 w-3 text-muted-foreground mr-1" />;
  if (typeof value === "string") return <Type className="h-3 w-3 text-primary mr-1" />;
  if (typeof value === "number") return <Hash className="h-3 w-3 text-orange-500 mr-1" />;
  if (typeof value === "boolean") return <ToggleLeft className="h-3 w-3 text-green-500 mr-1" />;
  if (Array.isArray(value)) return <AlignLeft className="h-3 w-3 text-blue-500 mr-1" />;
  if (typeof value === "object") return <Braces className="h-3 w-3 text-purple-500 mr-1" />;
  return <Code className="h-3 w-3 text-muted-foreground mr-1" />;
}

export function JsonEditor({ data, onChange, rootName = "Root", depth = 0, maxDepth = 4 }: JsonEditorProps) {
  const [internalData, setInternalData] = useState<JsonNode>(data);

  // Prevent infinite loops / overly deep tree crashes
  if (depth > maxDepth) {
    return <div className="text-xs text-muted-foreground italic border-l pl-4 py-2">Max depth ({maxDepth}) reached. Object stringified: {JSON.stringify(internalData)}</div>;
  }

  const handleFieldChange = (key: string, newValue: JsonValue) => {
    const updated = { ...internalData, [key]: newValue };
    setInternalData(updated);
    if (onChange) onChange(updated);
  };

  return (
    <Accordion type="multiple" defaultValue={["root"]} className="w-full">
      <AccordionItem value="root" className={depth === 0 ? "border rounded-lg bg-card shadow-sm" : "border-none"}>
        <AccordionTrigger className={`hover:no-underline hover:bg-muted/50 transition-colors ${depth === 0 ? "px-4" : "py-2"}`}>
          <div className="flex items-center gap-2">
            {getValueTypeIcon(internalData)}
            <span className="font-semibold">{rootName}</span>
            <span className="text-xs text-muted-foreground font-mono font-normal">
              {`{${Object.keys(internalData).length} keys}`}
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className={`${depth === 0 ? "px-4 pb-4" : "pl-6 pb-2"} pt-2 space-y-4`}>
          <div className={depth > 0 ? "border-l-2 border-muted/50 pl-4 space-y-4" : "space-y-4"}>
            {Object.entries(internalData).map(([key, value]) => {
              // Handle Primitive Render (String, Number)
              if (typeof value === "string" || typeof value === "number") {
                return (
                  <div key={key} className="grid grid-cols-[150px_1fr] items-center gap-4">
                    <Label className="flex items-center font-mono text-sm">
                      {getValueTypeIcon(value)}
                      {key}
                    </Label>
                    <Input 
                      value={value} 
                      type={typeof value === 'number' ? 'number' : 'text'}
                      onChange={(e) => handleFieldChange(key, typeof value === 'number' ? Number(e.target.value) : e.target.value)}
                      className="h-8 text-sm placeholder:text-muted-foreground/50 bg-background/50"
                    />
                  </div>
                );
              }

              // Handle Booleans (Switches)
              if (typeof value === "boolean") {
                return (
                  <div key={key} className="grid grid-cols-[150px_1fr] items-center gap-4">
                    <Label className="flex items-center font-mono text-sm">
                      {getValueTypeIcon(value)}
                      {key}
                    </Label>
                    <div className="flex items-center h-8">
                      <Switch 
                        checked={value} 
                        onCheckedChange={(checked) => handleFieldChange(key, checked)} 
                      />
                    </div>
                  </div>
                );
              }

              // Handle Nulls
              if (value === null) {
                return (
                  <div key={key} className="grid grid-cols-[150px_1fr] items-center gap-4">
                    <Label className="flex items-center font-mono text-sm">
                      {getValueTypeIcon(value)}
                      {key}
                    </Label>
                    <div className="h-8 flex items-center text-xs text-muted-foreground italic">
                      null
                    </div>
                  </div>
                )
              }

              // Handle Nested Object
              if (typeof value === "object" && !Array.isArray(value)) {
                return (
                  <div key={key} className="border border-border/50 rounded-md bg-muted/10 my-2">
                    <JsonEditor 
                      data={value as JsonNode} 
                      rootName={key} 
                      depth={depth + 1} 
                      maxDepth={maxDepth}
                      onChange={(updatedObj) => handleFieldChange(key, updatedObj)}
                    />
                  </div>
                );
              }

              // Handle Arrays (Read only display for now given prompt constraints)
              if (Array.isArray(value)) {
                 return (
                  <div key={key} className="grid grid-cols-[150px_1fr] items-start gap-4">
                    <Label className="flex items-center font-mono text-sm mt-2">
                      {getValueTypeIcon(value)}
                      {key}
                    </Label>
                    <div className="p-2 border rounded-md bg-muted/20 text-xs font-mono text-muted-foreground overflow-x-auto max-h-[100px]">
                      {JSON.stringify(value)}
                    </div>
                  </div>
                );
              }

              return null;
            })}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
