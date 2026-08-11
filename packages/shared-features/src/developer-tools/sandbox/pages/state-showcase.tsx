import { useState, createContext, useContext } from "react";
import { 
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
  Button,
  Separator,
  Input,
  Label,
  Switch,
  Badge
} from "@appsimple/ui";
import { Check, ChevronRight, Settings, User } from "lucide-react";

// --- Mock Global State via React Context ---
type WizardState = {
  step: number;
  profile: { name: string; role: string };
  settings: { emailAlerts: boolean; twoFactor: boolean };
  setStep: (step: number) => void;
  updateProfile: (data: Partial<WizardState['profile']>) => void;
  updateSettings: (data: Partial<WizardState['settings']>) => void;
};

const WizardContext = createContext<WizardState | null>(null);

function useWizard() {
  const context = useContext(WizardContext);
  if (!context) throw new Error("useWizard must be used within WizardProvider");
  return context;
}

function WizardProvider({ children }: { children: React.ReactNode }) {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState({ name: "", role: "Developer" });
  const [settings, setSettings] = useState({ emailAlerts: true, twoFactor: false });

  const updateProfile = (data: Partial<typeof profile>) => setProfile((p) => ({ ...p, ...data }));
  const updateSettings = (data: Partial<typeof settings>) => setSettings((s) => ({ ...s, ...data }));

  return (
    <WizardContext.Provider value={{ step, setStep, profile, settings, updateProfile, updateSettings }}>
      {children}
    </WizardContext.Provider>
  );
}

// --- Wizard Components ---

function WizardHeader() {
  const { step } = useWizard();
  
  return (
    <div className="flex items-center justify-between mb-8">
      {[
        { num: 1, title: "Profile", icon: User },
        { num: 2, title: "Settings", icon: Settings },
        { num: 3, title: "Review", icon: Check }
      ].map((s, i) => (
        <div key={s.num} className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center font-medium
              ${step === s.num ? "bg-primary text-primary-foreground" : 
                step > s.num ? "bg-primary/20 text-primary border border-primary/30" : 
                "bg-muted text-muted-foreground border"}`}>
              {step > s.num ? <Check className="h-4 w-4" /> : s.num}
            </div>
            <span className={`text-sm font-medium ${step >= s.num ? 'text-foreground' : 'text-muted-foreground'}`}>{s.title}</span>
          </div>
          {i < 2 && <ChevronRight className="h-4 w-4 text-muted-foreground ml-4" />}
        </div>
      ))}
    </div>
  );
}

function StepOne() {
  const { profile, updateProfile, setStep } = useWizard();
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Profile Details</CardTitle>
        <CardDescription>Tell us a little bit about yourself.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Full Name</Label>
          <Input id="name" value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder="John Doe" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="role">Job Role</Label>
          <Input id="role" value={profile.role} onChange={(e) => updateProfile({ role: e.target.value })} />
        </div>
      </CardContent>
      <CardFooter className="flex justify-end">
        <Button onClick={() => setStep(2)}>Next Step <ChevronRight className="ml-2 h-4 w-4" /></Button>
      </CardFooter>
    </Card>
  );
}

function StepTwo() {
  const { settings, updateSettings, setStep } = useWizard();
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Account Settings</CardTitle>
        <CardDescription>Configure your security and notification preferences.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between border-b pb-4">
          <div className="space-y-0.5">
            <Label>Email Alerts</Label>
            <p className="text-sm text-muted-foreground">Receive updates about your account activity.</p>
          </div>
          <Switch checked={settings.emailAlerts} onCheckedChange={(c) => updateSettings({ emailAlerts: c })} />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Two-Factor Authentication</Label>
            <p className="text-sm text-muted-foreground">Secure your account with 2FA.</p>
          </div>
          <Switch checked={settings.twoFactor} onCheckedChange={(c) => updateSettings({ twoFactor: c })} />
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
        <Button onClick={() => setStep(3)}>Next Step <ChevronRight className="ml-2 h-4 w-4" /></Button>
      </CardFooter>
    </Card>
  );
}

function StepThree() {
  const { profile, settings, setStep } = useWizard();
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Review & Confirm</CardTitle>
        <CardDescription>Please verify your information before completing.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
         <div>
           <h4 className="text-sm font-medium mb-2 border-b pb-1">Profile Summary</h4>
           <dl className="grid grid-cols-2 gap-2 text-sm">
             <dt className="text-muted-foreground">Name:</dt>
             <dd className="font-medium">{profile.name || 'Not provided'}</dd>
             <dt className="text-muted-foreground">Role:</dt>
             <dd className="font-medium">{profile.role}</dd>
           </dl>
         </div>
         <div>
           <h4 className="text-sm font-medium mb-2 border-b pb-1">Settings Summary</h4>
           <dl className="grid grid-cols-2 gap-2 text-sm items-center">
             <dt className="text-muted-foreground">Email Alerts:</dt>
             <dd><Badge variant={settings.emailAlerts ? 'default' : 'secondary'}>{settings.emailAlerts ? 'Enabled' : 'Disabled'}</Badge></dd>
             <dt className="text-muted-foreground">2FA Setup:</dt>
             <dd><Badge variant={settings.twoFactor ? 'default' : 'secondary'}>{settings.twoFactor ? 'Enabled' : 'Disabled'}</Badge></dd>
           </dl>
         </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
        <Button onClick={() => alert("Wizard complete!")}>Confirm</Button>
      </CardFooter>
    </Card>
  );
}

// --- Main Page Export ---

export function StateShowcase() {
  return (
    <div className="space-y-10 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Shared State Patterns</h1>
        <p className="text-muted-foreground mt-2">Demonstrating data flow and synchronization across isolated components.</p>
      </div>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Multi-Step Wizard</h2>
        <p className="text-sm text-muted-foreground max-w-2xl mb-6">
          This example uses a custom React Context provider to maintain a global `state` atom. The Header, Step One, Step Two, and Step Three components all read and mutate the exact same state instance without prop drilling.
        </p>
        
        <div className="border bg-card/30 rounded-xl p-8 max-w-3xl">
          <WizardProvider>
            <WizardHeader />
            <WizardContext.Consumer>
              {(ctx) => (
                <div className="mt-8 transition-all">
                  {ctx?.step === 1 && <StepOne />}
                  {ctx?.step === 2 && <StepTwo />}
                  {ctx?.step === 3 && <StepThree />}
                </div>
              )}
            </WizardContext.Consumer>
          </WizardProvider>
        </div>
      </section>

    </div>
  );
}
