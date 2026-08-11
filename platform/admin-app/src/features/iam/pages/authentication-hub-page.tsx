import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@appsimple/ui";
import { Key, Paintbrush, ShieldCheck } from "lucide-react";
import { AuthProvidersTab } from "../components/auth-providers-tab";
import { AuthBrandingTab } from "../components/auth-branding-tab";
import { AuthSecurityTab } from "../components/auth-security-tab";

export function AuthenticationHubPage() {
  const [activeTab, setActiveTab] = useState("providers");

  return (
    <div className="space-y-6 max-h-[calc(100vh-2rem)] flex flex-col p-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Key className="w-8 h-8 text-indigo-600" />
            Authentication & SSO
          </h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
            Configure how End-Users identity themselves to the platform. Manage Enterprise SAML connections, Social Logins, and customize the visual branding of your Login portals.
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="w-fit">
          <TabsTrigger value="providers" className="gap-2"><Key className="w-4 h-4"/> Identity Providers (IdP)</TabsTrigger>
          <TabsTrigger value="branding" className="gap-2"><Paintbrush className="w-4 h-4"/> Login Experience</TabsTrigger>
          <TabsTrigger value="security" className="gap-2"><ShieldCheck className="w-4 h-4"/> Security & MFA</TabsTrigger>
        </TabsList>

        <TabsContent value="providers" className="flex-1 mt-4 overflow-y-auto custom-scrollbar">
           <AuthProvidersTab />
        </TabsContent>

        <TabsContent value="branding" className="flex-1 mt-4 overflow-y-auto custom-scrollbar">
           <AuthBrandingTab />
        </TabsContent>

        <TabsContent value="security" className="flex-1 mt-4 overflow-y-auto custom-scrollbar">
           <AuthSecurityTab />
        </TabsContent>
        
      </Tabs>
    </div>
  );
}
