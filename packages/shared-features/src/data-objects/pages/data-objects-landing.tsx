import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardDescription } from "@appsimple/ui";
import { Database } from "lucide-react";

export function DataObjectsLanding() {
  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-primary/10 rounded-xl">
          <Database className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">App Data</h1>
          <p className="text-muted-foreground mt-1">Manage your custom collections and application records.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link to="/admin/site-structure/data-objects/studio" className="block group">
          <Card className="h-full transition-all duration-200 border-border/50 hover:border-primary/50 hover:shadow-md hover:bg-card/80">
            <CardHeader>
              <CardTitle className="text-lg group-hover:text-primary transition-colors">Data Structure</CardTitle>
              <CardDescription>View the fields and structure of your app's collections.</CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link to="/admin/site-structure/data-objects/records" className="block group">
          <Card className="h-full transition-all duration-200 border-border/50 hover:border-primary/50 hover:shadow-md hover:bg-card/80">
            <CardHeader>
              <CardTitle className="text-lg group-hover:text-primary transition-colors">Data Explorer</CardTitle>
              <CardDescription>Browse, search, and manage records across your app collections.</CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  );
}
