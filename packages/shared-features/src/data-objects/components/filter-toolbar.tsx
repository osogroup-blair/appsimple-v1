import { Input, Button } from "@appsimple/ui";
import { Filter, Search } from "lucide-react";

interface FilterToolbarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
}

export function FilterToolbar({ searchQuery, setSearchQuery }: FilterToolbarProps) {
  return (
    <div className="flex flex-col md:flex-row items-center gap-4 bg-muted/20 p-3 rounded-lg border mb-4 shadow-sm">
      <div className="flex-1 w-full flex items-center gap-4">
        <div className="flex-1">
          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5 flex items-center gap-1.5"><Search className="w-3 h-3"/> Global Data Index</label>
          <Input 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Fuzzy search across all local structure fields natively..." 
            className="h-9 bg-background shadow-sm w-full max-w-sm" 
          />
        </div>
      </div>
      <div className="flex items-end self-end sm:self-auto h-full pt-5">
        <Button variant="outline" size="icon" className="h-9 w-9 bg-background shadow-sm cursor-not-allowed opacity-50" title="Advanced filtering disabled pending explicit Schema types.">
          <Filter className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
