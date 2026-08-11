import * as React from 'react';
import { useBlueprintOptions, type EntityRefType } from '../../hooks/use-blueprint-options';
import { Button, Popover, PopoverContent, PopoverTrigger, Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, Badge } from '@appsimple/ui';
import { Plus, X, Check } from 'lucide-react';
import { cn } from '@appsimple/ui';

interface MultiReferencePickerProps {
  entityType: EntityRefType | null;
  values: string[];
  onChange: (values: string[]) => void;
  label?: string;
  addLabel?: string;
  className?: string;
}

export function MultiReferencePicker({ entityType, values, onChange, addLabel = 'Add Reference', className }: MultiReferencePickerProps) {
  const [open, setOpen] = React.useState(false);
  const options = useBlueprintOptions(entityType);

  const selectedOptions = values
    .map(val => options.find(o => o.id === val))
    .filter((opt): opt is NonNullable<typeof opt> => Boolean(opt));

  const toggleOption = (id: string) => {
    if (values.includes(id)) {
      onChange(values.filter(v => v !== id));
    } else {
      onChange([...values, id]);
    }
  };

  const removeOption = (id: string) => {
    onChange(values.filter(v => v !== id));
  };

  return (
    <div className={cn("space-y-3", className)}>
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedOptions.map(opt => (
            <Badge key={opt.id} variant="secondary" className="pl-2 pr-1 py-1 gap-1 text-xs font-medium bg-muted/50 hover:bg-muted border border-border">
              <span className="truncate max-w-[200px]">{opt.name}</span>
              <span className="text-[10px] text-muted-foreground mr-1 font-mono hidden sm:inline-block">({opt.id})</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-4 w-4 rounded-full ml-1 hover:bg-destructive/20 hover:text-destructive"
                onClick={() => removeOption(opt.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1 border-dashed" disabled={!entityType}>
            <Plus className="w-3.5 h-3.5" />
            {!entityType ? 'Select type first' : addLabel}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search..." />
            <CommandList>
              <CommandEmpty>No matching item found.</CommandEmpty>
              <CommandGroup>
                {options.map((opt) => (
                  <CommandItem
                    key={opt.id}
                    value={`${opt.name} ${opt.id}`} // index for searching
                    onSelect={() => toggleOption(opt.id)}
                  >
                    <Check className={cn('mr-2 h-4 w-4', values.includes(opt.id) ? 'opacity-100 text-indigo-500' : 'opacity-0')} />
                    <div className="flex flex-col">
                      <span className="font-medium text-sm">{opt.name}</span>
                      <span className="text-xs text-muted-foreground font-mono">{opt.id}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
