import * as React from 'react';
import { useBlueprintOptions, type EntityRefType } from '../../hooks/use-blueprint-options';
import { Button, Popover, PopoverContent, PopoverTrigger, Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@appsimple/ui';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@appsimple/ui';

interface ReferencePickerProps {
  entityType: EntityRefType | null;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function ReferencePicker({ entityType, value, onChange, placeholder = 'Select reference...', className, disabled }: ReferencePickerProps) {
  const [open, setOpen] = React.useState(false);
  const options = useBlueprintOptions(entityType);

  const selectedOption = options.find((opt) => opt.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || !entityType}
          className={cn('w-full justify-between h-10 px-3', className)}
        >
          <span className="truncate">
            {selectedOption ? (
              <>
                <span className="font-medium mr-2">{selectedOption.name}</span>
                <span className="text-muted-foreground text-xs font-mono">{selectedOption.id}</span>
              </>
            ) : (
              <span className="text-muted-foreground">{!entityType ? 'Select type first' : placeholder}</span>
            )}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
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
                  value={`${opt.name} ${opt.id}`} // Index for searching
                  onSelect={() => {
                    onChange(opt.id === value ? '' : opt.id);
                    setOpen(false);
                  }}
                >
                  <Check className={cn('mr-2 h-4 w-4', value === opt.id ? 'opacity-100' : 'opacity-0')} />
                  <div className="flex flex-col">
                    <span className="font-medium">{opt.name}</span>
                    <span className="text-xs text-muted-foreground font-mono">{opt.id}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
