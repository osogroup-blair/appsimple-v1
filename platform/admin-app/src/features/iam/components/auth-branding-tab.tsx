import { useState, useEffect } from "react";
import { Card, Input, Button } from "@appsimple/ui";
import { UploadCloud, CheckCircle2, Globe, Palette } from "lucide-react";
import { useAuthBranding, useUpdateAuthBranding } from "../api/authentication";

export function AuthBrandingTab() {
  const { data: branding, isLoading } = useAuthBranding();
  const updateBranding = useUpdateAuthBranding();
  
  const [formData, setFormData] = useState<any>({
     primaryColor: '#4F46E5',
     logoUrl: '/logo.svg',
     customDomain: 'auth.platform.io'
  });

  useEffect(() => {
     if (branding) setFormData(branding);
  }, [branding]);

  const handleSave = () => {
      updateBranding.mutate(formData);
  };

  if (isLoading) return <div className="p-8">Loading Studio Engine...</div>;

  return (
    <Card className="h-full bg-card/50 overflow-hidden flex flex-col">
       <div className="grid grid-cols-1 lg:grid-cols-2 h-full divide-y lg:divide-y-0 lg:divide-x flex-1 overflow-hidden">
          
          <div className="p-6 overflow-y-auto custom-scrollbar flex flex-col space-y-8 bg-background">
             <div>
               <h3 className="text-xl font-bold mb-1">Branding Studio</h3>
               <p className="text-sm text-muted-foreground">Customize the exact visual experience End-Users see during authentication.</p>
             </div>

             <div className="space-y-6">
                <div className="space-y-3">
                   <label className="text-sm font-semibold flex items-center gap-2">
                     <UploadCloud className="w-4 h-4 text-indigo-500" /> Platform Logo
                   </label>
                   <div className="flex gap-4 items-center">
                      <div className="w-16 h-16 rounded-xl border-2 border-dashed flex items-center justify-center bg-muted">
                        <img src={formData.logoUrl} alt="logo" className="max-w-[80%] max-h-[80%] opacity-80" onError={(e) => (e.currentTarget.style.display = 'none')} />
                      </div>
                      <Button variant="outline" size="sm">Upload Asset</Button>
                   </div>
                   <p className="text-xs text-muted-foreground">Supported: SVG/PNG, Max 2MB.</p>
                </div>

                <div className="space-y-3">
                   <label className="text-sm font-semibold flex items-center gap-2">
                     <Palette className="w-4 h-4 text-indigo-500" /> Primary Color (HEX)
                   </label>
                   <div className="flex gap-3">
                      <Input value={formData.primaryColor || ''} onChange={e => setFormData({...formData, primaryColor: e.target.value})} className="max-w-[150px] font-mono" />
                      <div className="w-10 h-10 rounded-md shadow-inner transition-colors" style={{ backgroundColor: formData.primaryColor }} />
                   </div>
                </div>

                <div className="space-y-3 border-t pt-6">
                   <label className="text-sm font-semibold flex items-center gap-2">
                     <Globe className="w-4 h-4 text-indigo-500" /> Custom Auth Domain
                   </label>
                   <Input value={formData.customDomain || ''} onChange={e => setFormData({...formData, customDomain: e.target.value})} />
                   <div className="flex items-center gap-2 mt-2 p-2 rounded bg-green-500/10 text-green-700 text-xs font-semibold border border-green-500/20">
                     <CheckCircle2 className="w-3.5 h-3.5" /> DNS Verified & SSL Issued
                   </div>
                </div>

                <div className="pt-6">
                   <Button onClick={handleSave} disabled={updateBranding.isPending} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                      {updateBranding.isPending ? "Generating Preview..." : "Save Publish Changes"}
                   </Button>
                </div>
             </div>
          </div>

          <div className="p-8 bg-zinc-950/10 flex flex-col items-center justify-center relative overflow-y-auto">
             <div className="absolute top-4 left-6 text-xs font-bold uppercase tracking-widest text-muted-foreground/60">Live Preview</div>
             
             <div className="w-full max-w-sm bg-background p-8 rounded-2xl shadow-xl border border-border/50 animate-in fade-in slide-in-from-bottom-8">
                <div className="w-12 h-12 bg-muted rounded-xl mb-6 mx-auto flex items-center justify-center">
                   <img src={formData.logoUrl} className="w-8 h-8 opacity-50" onError={(e) => (e.currentTarget.style.display = 'none')} />
                </div>
                <h2 className="text-2xl font-bold text-center mb-2">Welcome Back</h2>
                <p className="text-sm text-center text-muted-foreground mb-8">Sign in to your account</p>

                <div className="space-y-4">
                   <Input placeholder="Email Address" disabled className="bg-muted/50" />
                   <Input placeholder="Password" disabled className="bg-muted/50" />
                   <Button style={{ backgroundColor: formData.primaryColor }} className="w-full text-white hover:opacity-90 mb-6">Continue</Button>
                   
                   <div className="relative">
                      <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                      <div className="relative flex justify-center text-xs uppercase"><span className="bg-background px-2 text-muted-foreground">Or continue with</span></div>
                   </div>

                   <Button variant="outline" className="w-full text-foreground bg-card">Google</Button>
                   <Button variant="outline" className="w-full text-foreground bg-card">Microsoft Azure</Button>
                </div>
             </div>

          </div>
       </div>
    </Card>
  );
}
