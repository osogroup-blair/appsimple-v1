import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { Input, Button } from '@appsimple/ui';

interface StringListEditorProps {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  addLabel?: string;
}

export function StringListEditor({ items, onChange, placeholder = 'Enter item...', addLabel = 'Add Item' }: StringListEditorProps) {
  const addItem = () => onChange([...items, '']);
  const updateItem = (idx: number, value: string) => onChange(items.map((item, i) => i === idx ? value : item));
  const removeItem = (idx: number) => onChange(items.filter((_, i) => i !== idx));

  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2 group">
          <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          <Input
            value={item}
            onChange={e => updateItem(idx, e.target.value)}
            placeholder={placeholder}
            className="h-8 text-sm shadow-none"
          />
          <ConfirmDeleteDialog onConfirm={() => removeItem(idx)}><Button variant="ghost" size="icon"  className="h-7 w-7 shrink-0 text-red-500/50 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 transition-opacity">
            <Trash2 className="w-3.5 h-3.5" />
          </Button></ConfirmDeleteDialog>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addItem} className="h-7 text-xs gap-1 mt-1">
        <Plus className="w-3 h-3" /> {addLabel}
      </Button>
    </div>
  );
}
