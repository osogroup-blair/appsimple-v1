import type { Table } from "@tanstack/react-table";
import { Input } from "./input";
import { Search } from "lucide-react";

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  placeholder?: string;
}

export function DataTableToolbar<TData>({ table, placeholder = "Search..." }: DataTableToolbarProps<TData>) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex flex-1 items-center space-x-2 relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={(table.getState().globalFilter as string) ?? ""}
          onChange={(event) => table.setGlobalFilter(String(event.target.value))}
          className="h-9 w-[150px] lg:w-[350px] pl-9 bg-background/50 focus-visible:bg-background"
        />
      </div>
    </div>
  )
}
