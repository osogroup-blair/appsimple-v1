import { useState, useEffect } from "react";
import { Card, Button, Checkbox, Input } from "@appsimple/ui";
import { ShieldAlert, Clock, Smartphone, Mail, Settings2 } from "lucide-react";
import { useSecurityPolicy, useUpdateSecurityPolicy } from "../api/authentication";

export function AuthSecurityTab() {
  const { data: policy, isLoading } = useSecurityPolicy();
  const updatePolicy = useUpdateSecurityPolicy();

  const [formData, setFormData] = useState<any>({
    mfaEnforced: false,
    allowedFactors: ['TOTP'],
    jwtExpirationMins: 15,
    absoluteTimeoutDays: 7,
    passwordMinLength: 12,
    passwordRequireSpecial: true,
    passwordRequireNumber: true,
    passwordRequireUpper: true
  });

  useEffect(() => {
    if (policy) setFormData(policy);
  }, [policy]);

  const handleSave = () => {
    updatePolicy.mutate(formData);
  };

  const toggleFactor = (factor: string) => {
     let factors = [...formData.allowedFactors];
     if (factors.includes(factor)) factors = factors.filter(f => f !== factor);
     else factors.push(factor);
     setFormData({ ...formData, allowedFactors: factors });
  };

  if (isLoading) return <div className="p-8">Loading Security Engine...</div>;

  return (
    <Card className="h-full p-8 bg-card/50 flex flex-col overflow-y-auto custom-scrollbar">
       <div className="mb-8 max-w-2xl">
          <h3 className="text-xl font-bold mb-1">Security & MFA Policies</h3>
          <p className="text-sm text-muted-foreground">Define strict border-control rules, enforce Multi-Factor Authentication universally, and clamp down on Session lifetimes.</p>
       </div>

       <div className="max-w-3xl space-y-8">
          
          <div className="space-y-4">
             <h4 className="font-semibold text-lg flex items-center gap-2 border-b pb-2">
               <ShieldAlert className="w-5 h-5 text-indigo-500" /> Multi-Factor Authentication (MFA)
             </h4>
             
             <Card className={`p-5 transition-colors ${formData.mfaEnforced ? 'border-indigo-500/20 bg-indigo-500/5' : 'bg-card'}`}>
                <div className="flex items-start gap-4">
                   <Checkbox 
                      checked={formData.mfaEnforced} 
                      onCheckedChange={(c) => setFormData({...formData, mfaEnforced: !!c})}
                      className="mt-1" 
                   />
                   <div>
                      <h5 className="font-semibold">Enforce MFA Globally</h5>
                      <p className="text-sm text-muted-foreground mt-1">Require all users to configure a secondary factor before accessing any Tenant data. Applies to native credentials and specific SSO bypasses.</p>
                   </div>
                </div>
             </Card>

             <div className="grid md:grid-cols-2 gap-4 pl-8">
                 <Card className="p-4 border-dashed hover:border-indigo-500 transition-colors cursor-pointer bg-card" onClick={() => toggleFactor('TOTP')}>
                    <div className="flex items-center gap-3 mb-2">
                       <Smartphone className="w-5 h-5 text-zinc-500" />
                       <h6 className="font-semibold">Authenticator App (TOTP)</h6>
                    </div>
                    <p className="text-xs text-muted-foreground">Supports Google Authenticator, Authy, and Apple Passwords.</p>
                    <div className="mt-4 flex items-center gap-2 text-xs">
                       <Checkbox checked={formData.allowedFactors.includes('TOTP')} /> <span className="font-mono">Allowed Factor</span>
                    </div>
                 </Card>
                 <Card className="p-4 border-dashed hover:border-indigo-500 transition-colors cursor-pointer bg-card" onClick={() => toggleFactor('EMAIL_OTP')}>
                    <div className="flex items-center gap-3 mb-2">
                       <Mail className="w-5 h-5 text-zinc-500" />
                       <h6 className="font-semibold">Email OTP</h6>
                    </div>
                    <p className="text-xs text-muted-foreground">Sends a 6-digit Time-Based Token to the registered user email.</p>
                    <div className="mt-4 flex items-center gap-2 text-xs">
                       <Checkbox checked={formData.allowedFactors.includes('EMAIL_OTP')} /> <span className="font-mono">Allowed Factor</span>
                    </div>
                 </Card>
             </div>
          </div>

          <div className="space-y-4 pt-6">
             <h4 className="font-semibold text-lg flex items-center gap-2 border-b pb-2">
               <Clock className="w-5 h-5 text-indigo-500" /> Session Lifetimes
             </h4>
             
             <div className="space-y-4 pl-2">
                <div className="flex justify-between items-center max-w-lg">
                   <div>
                     <span className="text-sm font-semibold">JWT Expiration</span>
                     <p className="text-xs text-muted-foreground">Access Token lifespan before silent refresh.</p>
                   </div>
                   <div className="flex items-center gap-2">
                     <Input 
                        type="number" 
                        value={formData.jwtExpirationMins} 
                        onChange={(e) => setFormData({...formData, jwtExpirationMins: e.target.value})} 
                        className="w-20 text-right" 
                     />
                     <span className="text-sm text-muted-foreground">Mins</span>
                   </div>
                </div>
                
                <div className="flex justify-between items-center max-w-lg">
                   <div>
                     <span className="text-sm font-semibold">Absolute Session Timeout</span>
                     <p className="text-xs text-muted-foreground">Force re-authentication after TTL regardless of activity.</p>
                   </div>
                   <div className="flex items-center gap-2">
                     <Input 
                        type="number" 
                        value={formData.absoluteTimeoutDays} 
                        onChange={(e) => setFormData({...formData, absoluteTimeoutDays: e.target.value})} 
                        className="w-20 text-right" 
                     />
                     <span className="text-sm text-muted-foreground">Days</span>
                   </div>
                </div>
             </div>
          </div>

          <div className="space-y-4 pt-6">
             <h4 className="font-semibold text-lg flex items-center gap-2 border-b pb-2">
               <Settings2 className="w-5 h-5 text-indigo-500" /> Password Policy
             </h4>
             
             <div className="grid grid-cols-2 gap-y-4 max-w-lg pl-2">
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setFormData({...formData, passwordRequireSpecial: !formData.passwordRequireSpecial})}>
                   <Checkbox checked={formData.passwordRequireSpecial} /> <span className="text-sm">Require Special Character</span>
                </div>
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setFormData({...formData, passwordRequireNumber: !formData.passwordRequireNumber})}>
                   <Checkbox checked={formData.passwordRequireNumber} /> <span className="text-sm">Require Numeric</span>
                </div>
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setFormData({...formData, passwordRequireUpper: !formData.passwordRequireUpper})}>
                   <Checkbox checked={formData.passwordRequireUpper} /> <span className="text-sm">Require Uppercase</span>
                </div>
                <div className="flex items-center gap-2">
                   <span className="text-sm font-semibold">Minimum Length:</span>
                   <Input 
                      type="number" 
                      value={formData.passwordMinLength} 
                      onChange={(e) => setFormData({...formData, passwordMinLength: e.target.value})} 
                      className="w-16 text-center h-8" 
                   />
                </div>
             </div>
          </div>

          <div className="pt-8 flex justify-end">
             <Button 
                onClick={handleSave} 
                disabled={updatePolicy.isPending} 
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
             >
                {updatePolicy.isPending ? "Validating Rules..." : "Save Security Policies"}
             </Button>
          </div>
       </div>
    </Card>
  );
}
