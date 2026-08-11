// @ts-nocheck
import { Users, Activity, CreditCard } from "lucide-react";
import { MetricCard } from "../components/metric-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@appsimple/ui";

export function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Overview of your platform's key performance indicators.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Revenue"
          value="$45,231.89"
          icon={<CreditCard className="h-4 w-4" />}
          trend={{ value: "+20.1%", label: "from last month", isPositive: true }}
        />
        <MetricCard
          title="Active Users"
          value="+2350"
          icon={<Users className="h-4 w-4" />}
          trend={{ value: "+180.1%", label: "from last month", isPositive: true }}
        />
        <MetricCard
          title="Sales"
          value="+12,234"
          icon={<CreditCard className="h-4 w-4" />}
          trend={{ value: "+19%", label: "from last month", isPositive: true }}
        />
        <MetricCard
          title="Active Now"
          value="+573"
          icon={<Activity className="h-4 w-4" />}
          trend={{ value: "+201", label: "since last hour", isPositive: true }}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent className="pl-2 h-[350px] flex items-center justify-center border-t border-border/50 bg-muted/20">
            <span className="text-muted-foreground">Chart Area Placeholder</span>
          </CardContent>
        </Card>
        
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Recent Sales</CardTitle>
            <CardDescription>You made 265 sales this month.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none">Customer {i}</p>
                    <p className="text-sm text-muted-foreground">customer{i}@example.com</p>
                  </div>
                  <div className="ml-auto font-medium">+$1,999.00</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
