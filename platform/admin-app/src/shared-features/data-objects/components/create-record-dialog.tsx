import { useState } from "react";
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
import { useCreateRecord } from "../api/data";

interface CreateRecordDialogProps {
  open: boolean;
  onClose: () => void;
  modelName: string;
  /** Column keys inferred from the existing data (used to build a dynamic form) */
  columns: string[];
}

export function CreateRecordDialog({ open, onClose, modelName, columns }: CreateRecordDialogProps) {
  const createRecord = useCreateRecord(modelName);
  // Dynamic form state keyed by column name
  const [fields, setFields] = useState<Record<string, string>>({});

  // Exclude auto-generated / read-only fields
  const editableColumns = columns.filter(
    (c) => !["id", "createdAt", "updatedAt"].includes(c)
  );

  const handleChange = (col: string, value: string) => {
    setFields((prev) => ({ ...prev, [col]: value }));
  };

  const handleSubmit = async () => {
    try {
      await createRecord.mutateAsync(fields);
      toast.success(`Record created in ${modelName}`);
      setFields({});
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to create record");
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) { setFields({}); onClose(); } }}>
      <SheetContent className="sm:max-w-[600px] w-[90vw] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-2xl mt-4">Add Record — {modelName}</SheetTitle>
          <SheetDescription>
            Fill in the database fields below. Auto-generated parameters (id, timestamps) are mapped natively.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-8 max-h-[75vh] overflow-y-auto px-1">
          {editableColumns.length === 0 ? (
            <p className="text-sm text-muted-foreground">No editable fields detected. All fields may be auto-generated.</p>
          ) : (
            editableColumns.map((col) => (
              <div key={col} className="grid gap-1.5">
                <Label htmlFor={`field-${col}`} className="capitalize text-sm">
                  {col}
                </Label>
                <Input
                  id={`field-${col}`}
                  placeholder={col}
                  value={fields[col] ?? ""}
                  onChange={(e) => handleChange(col, e.target.value)}
                />
              </div>
            ))
          )}
        </div>

        <SheetFooter className="mt-8">
          <Button variant="outline" onClick={onClose} size="lg">Cancel</Button>
          <Button onClick={handleSubmit} disabled={createRecord.isPending} size="lg" className="bg-indigo-600 hover:bg-indigo-700">
            {createRecord.isPending ? "Creating…" : "Create Database Context"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
