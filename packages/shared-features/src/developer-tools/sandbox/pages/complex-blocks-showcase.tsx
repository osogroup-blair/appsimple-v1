import { MetricCard } from '../../../core/components/metric-card'; import { EmptyState } from '../../../core/states/empty-state'; import { ErrorState } from '../../../core/states/error-state'; import { LoadingState } from '../../../core/states/loading-state';
import { Separator, Button } from "@appsimple/ui";
import { Users, ServerCrash, SearchX } from "lucide-react";

export function ComplexBlocksShowcase() {
  return (
    <div className="space-y-10 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Complex Blocks</h1>
        <p className="text-muted-foreground mt-2">Shared generic assemblies and data views.</p>
      </div>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Metric Cards</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <MetricCard
            title="Total Users"
            value="14,231"
            icon={<Users className="h-4 w-4" />}
            trend={{ value: "+20.1%", label: "from last month", isPositive: true }}
          />
          <MetricCard
            title="Churn Rate"
            value="4.3%"
            icon={<Users className="h-4 w-4" />}
            trend={{ value: "+1.2%", label: "from last month", isPositive: false }}
          />
          <MetricCard
            title="Active Sessions"
            value="892"
            icon={<ServerCrash className="h-4 w-4" />}
            description="Across all cluster regions"
          />
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">State Handlers</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <div className="border rounded-lg bg-card p-4 flex flex-col h-[300px]">
            <h3 className="text-sm font-medium mb-4">Loading State</h3>
            <div className="flex-1 flex items-center justify-center border-dashed border-2 rounded-md bg-muted/10">
              <LoadingState message="Fetching required data..." />
            </div>
          </div>

          <div className="border rounded-lg bg-card p-4 flex flex-col h-[300px]">
            <h3 className="text-sm font-medium mb-4">Empty State</h3>
            <div className="flex-1 flex items-center justify-center border-dashed border-2 rounded-md bg-muted/10">
              <EmptyState 
                title="No users found" 
                description="Your search query did not match any active users."
                icon={<SearchX className="h-10 w-10 text-muted-foreground/50" />}
                action={<Button variant="outline" className="mt-4">Clear Filters</Button>}
              />
            </div>
          </div>

          <div className="border rounded-lg bg-card p-4 flex flex-col h-[300px]">
            <h3 className="text-sm font-medium mb-4">Error State</h3>
            <div className="flex-1 flex items-center justify-center border-dashed border-2 rounded-md bg-muted/10">
              <ErrorState 
                title="Connection Failed" 
                description="Unable to reach the upstream database provider." 
              />
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}
