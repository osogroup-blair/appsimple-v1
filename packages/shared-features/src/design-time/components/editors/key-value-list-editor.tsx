import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { Input, Button } from '@appsimple/ui';

interface KeyValueListEditorProps {
  value: Record<string, string>;
  onChange: (val: Record<string, string>) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  addLabel?: string;
}

export function KeyValueListEditor({ 
  value, 
  onChange, 
  keyPlaceholder = 'Key...', 
  valuePlaceholder = 'Value...', 
  addLabel = 'Add Pair' 
}: KeyValueListEditorProps) {
  
  const entries = Object.entries(value || {});

  const updateKey = (oldKey: string, newKey: string) => {
    // If the new key is empty or unchanged, still apply it (delete old, add new)
    // Avoid overwriting an existing key immediately unless they meant to
    const newVal = { ...value };
    const val = newVal[oldKey];
    delete newVal[oldKey];
    newVal[newKey] = val;
    onChange(newVal);
  };

  const updateValue = (key: string, val: string) => {
    onChange({ ...value, [key]: val });
  };

  const removeEntry = (key: string) => {
    const newVal = { ...value };
    delete newVal[key];
    onChange(newVal);
  };

  const addEntry = () => {
    let suffix = 1;
    let newKey = `new_key`;
    while (value && value[newKey] !== undefined) {
      newKey = `new_key_${suffix++}`;
    }
    onChange({ ...value, [newKey]: '' });
  };

  return (
    <div className="space-y-2">
      {entries.length === 0 && (
        <div className="text-center py-4 border-dashed border-2 rounded-lg bg-muted/10 opacity-70">
          <p className="text-muted-foreground font-mono text-[11px] mb-2">No mappings configured.</p>
        </div>
      )}
      {entries.map(([key, val], idx) => (
        <div key={idx} className="flex items-center gap-2 group">
          <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          <Input 
             value={key} 
             onChange={e => updateKey(key, e.target.value)} 
             placeholder={keyPlaceholder} 
             className="h-8 text-sm shadow-none font-mono text-indigo-600 dark:text-indigo-400 w-1/3" 
          />
          <Input 
             value={val} 
             onChange={e => updateValue(key, e.target.value)} 
             placeholder={valuePlaceholder} 
             className="h-8 text-sm shadow-none flex-1" 
          />
          <ConfirmDeleteDialog onConfirm={() => removeEntry(key)}>
            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-red-500/50 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-opacity">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </ConfirmDeleteDialog>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addEntry} className="h-7 text-xs gap-1 mt-1">
        <Plus className="w-3 h-3" /> {addLabel}
      </Button>
    </div>
  );
}
