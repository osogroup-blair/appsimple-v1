// @ts-nocheck
import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@appsimple/ui";
import { cn } from "@appsimple/ui";

interface MetricCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  trend?: {
    value: string | number;
    label: string;
    isPositive?: boolean;
  };
  className?: string;
}

export function MetricCard({ 
  title, 
  value, 
  description, 
  icon, 
  trend,
  className 
}: MetricCardProps) {
  return (
    <Card className={cn("", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {(description || trend) && (
          <div className="mt-1 flex items-center text-xs text-muted-foreground">
            {trend && (
              <span className={cn(
                "font-medium mr-2", 
                trend.isPositive ? "text-emerald-500" : trend.isPositive === false ? "text-destructive" : ""
              )}>
                {trend.value}
              </span>
            )}
            <span className={trend ? "opacity-80" : ""}>{trend?.label || description}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
