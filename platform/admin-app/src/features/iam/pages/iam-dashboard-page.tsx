import { useState } from "react";
import { PageHeader } from "../../../components/shared/page-header";
import { Tabs, TabsList, TabsTrigger, TabsContent, Card } from "@appsimple/ui";
import { AppRoleMatrixUI } from "../components/app-role-matrix-ui";
import { RolesPage } from "../../rbac/pages/roles-page";

export function IamDashboardPage() {
  const [activeTab, setActiveTab] = useState("catalog");

  return (
    <div className="space-y-6 max-h-screen flex flex-col">
      <PageHeader 
        title="Identity & Access Management (IAM)"
        description="Securely orchestrate roles and map explicit application-bounded permissions across the ecosystem."
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="w-fit">
          <TabsTrigger value="catalog">Global Roles Catalog</TabsTrigger>
          <TabsTrigger value="matrix">Application Scopes Matrix</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="flex-1 mt-4">
          <Card className="h-full p-6">
            {/* Embed the legacy RBAC Roles dictionary here so it's not nested under Users */}
            <div className="h-[600px] overflow-auto border rounded-md">
                <RolesPage />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="matrix" className="flex-1 mt-4">
          <Card className="h-full flex flex-col overflow-hidden bg-card/50">
            <AppRoleMatrixUI />
          </Card>
        </TabsContent>
        
      </Tabs>
    </div>
  );
}
