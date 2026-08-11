import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@appsimple/ui";

export function ComponentsPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Component Settings</h1>
        <p className="text-muted-foreground">Configure the default look for standard UI elements.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Border Radius & Styling</CardTitle>
          <CardDescription>Adjust component roundness and elevation shadows.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Coming Soon: Visual preview of updated component library styles driven by the Gateway configuration.</p>
        </CardContent>
      </Card>
    </div>
  );
}
