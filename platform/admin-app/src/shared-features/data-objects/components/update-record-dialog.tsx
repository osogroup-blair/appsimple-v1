import { useState, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
  Button,
  Input,
  Label,
} from "@appsimple/ui";
import { toast } from "sonner";
import { useUpdateRecord } from "../api/data";

interface UpdateRecordDialogProps {
  open: boolean;
  onClose: () => void;
  modelName: string;
  columns: string[];
  record: Record<string, any> | null;
}

export function UpdateRecordDialog({ open, onClose, modelName, columns, record }: UpdateRecordDialogProps) {
  const updateRecord = useUpdateRecord(modelName);
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open && record) {
      // Pre-fill fields with stringified record data
      const initialFields: Record<string, string> = {};
      columns.forEach(col => {
        if (record[col] !== undefined && record[col] !== null) {
          initialFields[col] = typeof record[col] === 'object' ? JSON.stringify(record[col]) : String(record[col]);
        }
      });
      setFields(initialFields);
    } else {
      setFields({});
    }
  }, [open, record, columns]);

  // Exclude auto-generated / read-only fields
  const editableColumns = columns.filter(
    (c) => !["id", "createdAt", "updatedAt"].includes(c)
  );

  const handleChange = (col: string, value: string) => {
    setFields((prev) => ({ ...prev, [col]: value }));
  };

  const handleSubmit = async () => {
    if (!record?.id) return;
    
    // Convert field values to original types if possible (super basic heuristic)
    const payload: Record<string, any> = {};
    Object.entries(fields).forEach(([key, value]) => {
      // Only send changed fields or just send everything editable
      if (value === "true") payload[key] = true;
      else if (value === "false") payload[key] = false;
      else if (!isNaN(Number(value)) && value.trim() !== '') payload[key] = Number(value);
      else payload[key] = value;
    });

    try {
      await updateRecord.mutateAsync({ id: record.id, data: payload });
      toast.success(`Record updated successfully`);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to update record");
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent className="sm:max-w-[600px] w-[90vw] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-2xl mt-4">Edit Record — {modelName}</SheetTitle>
          <SheetDescription>
            Modify the structured parameters below. Core structural dependencies (ID, timestamps) cannot be mutated natively.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-8 max-h-[75vh] overflow-y-auto px-1">
          {editableColumns.length === 0 ? (
            <p className="text-sm text-muted-foreground">No editable fields detected.</p>
          ) : (
            editableColumns.map((col) => (
              <div key={col} className="grid gap-1.5">
                <Label htmlFor={`update-${col}`} className="capitalize text-sm">
                  {col}
                </Label>
                <Input
                  id={`update-${col}`}
                  placeholder={col}
                  value={fields[col] ?? ""}
                  onChange={(e) => handleChange(col, e.target.value)}
                />
              </div>
            ))
          )}
        </div>

        <SheetFooter className="mt-8">
          <Button variant="outline" onClick={onClose} size="lg">Discard Draft</Button>
          <Button onClick={handleSubmit} disabled={updateRecord.isPending} size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white">
            {updateRecord.isPending ? "Syncing Pipeline…" : "Commit Structure"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
