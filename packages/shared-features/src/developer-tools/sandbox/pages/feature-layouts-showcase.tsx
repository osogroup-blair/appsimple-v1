import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription,
  Button,
  Separator,
  Input,
  Label,
  Avatar, AvatarFallback, AvatarImage,
  Badge,
  Tabs, TabsContent, TabsList, TabsTrigger
} from "@appsimple/ui";
import { Bell, CreditCard, Lock, User, Activity, LogOut } from "lucide-react";

export function FeatureLayoutsShowcase() {
  return (
    <div className="space-y-10 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Feature Layouts</h1>
        <p className="text-muted-foreground mt-2">Example compositions demonstrating how primitives combine into complete application screens.</p>
      </div>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">User Settings Dashboard</h2>
        <p className="text-sm text-muted-foreground max-w-2xl mb-6">
          A common master-detail layout heavily utilizing Cards, Tabs, Avatars, and Form elements. 
          This is an example of a fully assembled "Settings" page constructed dynamically using only Shadcn/UI structural primitives without custom CSS.
        </p>

        <div className="border bg-background rounded-xl overflow-hidden shadow-sm flex flex-col md:flex-row h-[600px]">
          
          {/* Mock Sidebar */}
          <div className="w-full md:w-64 border-r bg-card/50 p-6 flex flex-col gap-8">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src="https://github.com/shadcn.png" />
                <AvatarFallback>CN</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-sm">Blair</p>
                <p className="text-xs text-muted-foreground">Pro Plan</p>
              </div>
            </div>
            
            <nav className="flex flex-col gap-2">
              <Button variant="secondary" className="justify-start"><User className="mr-2 h-4 w-4" /> Profile</Button>
              <Button variant="ghost" className="justify-start"><Bell className="mr-2 h-4 w-4" /> Notifications</Button>
              <Button variant="ghost" className="justify-start"><Lock className="mr-2 h-4 w-4" /> Security</Button>
              <Button variant="ghost" className="justify-start"><CreditCard className="mr-2 h-4 w-4" /> Billing</Button>
            </nav>

            <div className="mt-auto">
              <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10">
                <LogOut className="mr-2 h-4 w-4" /> Log out
              </Button>
            </div>
          </div>

          {/* Mock Main Content */}
          <div className="flex-1 p-8 overflow-y-auto">
            <div className="max-w-3xl space-y-8">
              <div>
                <h3 className="text-2xl font-semibold tracking-tight">Profile</h3>
                <p className="text-sm text-muted-foreground mt-1">Manage your public silhouette and community presence.</p>
              </div>
              <Separator />
              
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>First Name</Label>
                    <Input defaultValue="Blair" />
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name</Label>
                    <Input defaultValue="Developer" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input defaultValue="blair@example.com" disabled />
                  <p className="text-[0.8rem] text-muted-foreground">To change your email address, contact support.</p>
                </div>
                <div className="space-y-2">
                  <Label>Bio</Label>
                  <textarea className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" defaultValue="I build things on the internet." />
                </div>
                <Button>Update Profile</Button>
              </div>

            </div>
          </div>
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">System Status Dashboard</h2>
        <div className="border bg-background p-8 rounded-xl">
          <Tabs defaultValue="overview" className="space-y-6">
            <div className="flex items-center justify-between">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
                <TabsTrigger value="reports" disabled>Reports</TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-green-600 border-green-600 bg-green-500/10">
                  <Activity className="h-3 w-3 mr-1" /> All Systems Operational
                </Badge>
              </div>
            </div>
            <TabsContent value="overview" className="space-y-4 outline-none">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" className="h-4 w-4 text-muted-foreground"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">$45,231.89</div>
                      <p className="text-xs text-muted-foreground">+20.1% from last month</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" className="h-4 w-4 text-muted-foreground"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">+2350</div>
                      <p className="text-xs text-muted-foreground">+180.1% from last month</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Sales</CardTitle>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" className="h-4 w-4 text-muted-foreground"><rect width="20" height="14" x="2" y="5" rx="2"></rect><path d="M2 10h20"></path></svg>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">+12,234</div>
                      <p className="text-xs text-muted-foreground">+19% from last month</p>
                    </CardContent>
                  </Card>
              </div>
            </TabsContent>
            <TabsContent value="analytics" className="outline-none">
              <div className="h-[200px] flex items-center justify-center border-2 border-dashed rounded-lg bg-muted/20">
                 <p className="text-muted-foreground text-sm">Analytics Chart Placeholder</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Authentication Flows</h2>
        <p className="text-sm text-muted-foreground max-w-2xl mb-6">
          Standard authentication and onboarding screens utilizing Cards, Forms, and Buttons.
        </p>

        <div className="border bg-muted/20 rounded-xl p-8 overflow-hidden relative">
          <Tabs defaultValue="login" className="w-full">
            <div className="flex justify-center mb-8">
              <TabsList>
                <TabsTrigger value="login">Log In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
                <TabsTrigger value="forgot">Forgot Password</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="login" className="flex justify-center mt-0 outline-none">
              <Card className="w-full max-w-[400px]">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-2xl text-center">Welcome back</CardTitle>
                  <CardDescription className="text-center">
                    Enter your email to sign in to your account
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Button variant="outline">
                      <svg role="img" viewBox="0 0 24 24" className="mr-2 h-4 w-4" fill="currentColor">
                        <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
                      </svg>
                      Google
                    </Button>
                    <Button variant="outline">
                      <svg role="img" viewBox="0 0 24 24" className="mr-2 h-4 w-4" fill="currentColor">
                        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                      </svg>
                      Github
                    </Button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Or continue with
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" placeholder="m@example.com" />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                         <Label htmlFor="password">Password</Label>
                         <div className="text-xs text-muted-foreground hover:underline cursor-pointer">Forgot password?</div>
                      </div>
                      <Input id="password" type="password" />
                    </div>
                    <Button className="w-full">Sign In</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="signup" className="flex justify-center mt-0 outline-none">
               <Card className="w-full max-w-[400px]">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-2xl text-center">Create an account</CardTitle>
                  <CardDescription className="text-center">
                    Enter your email below to create your account
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Button variant="outline">Google</Button>
                    <Button variant="outline">Github</Button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Or continue with
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-email">Email</Label>
                      <Input id="signup-email" type="email" placeholder="m@example.com" />
                    </div>
                    <div className="space-y-2">
                       <Label htmlFor="signup-password">Password</Label>
                       <Input id="signup-password" type="password" />
                    </div>
                    <Button className="w-full">Create Account</Button>
                    <div className="text-center text-sm text-muted-foreground mt-4">
                       Already have an account? <span className="text-primary hover:underline cursor-pointer">Sign in</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="forgot" className="flex justify-center mt-0 outline-none">
              <Card className="w-full max-w-[400px]">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-2xl text-center">Forgot Password</CardTitle>
                  <CardDescription className="text-center">
                    Enter your email address to receive a password reset link
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 mt-2">
                  <div className="space-y-2">
                    <Label htmlFor="forgot-email">Email</Label>
                    <Input id="forgot-email" type="email" placeholder="m@example.com" />
                  </div>
                  <Button className="w-full mt-4">Send Reset Link</Button>
                  <div className="text-center text-sm mt-4">
                     <span className="text-muted-foreground hover:text-foreground hover:underline cursor-pointer">
                        &larr; Back to Log in
                     </span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </section>

    </div>
  );
}
