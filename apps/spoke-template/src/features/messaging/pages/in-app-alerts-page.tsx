import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@appsimple/ui";
import { Button } from "@appsimple/ui";
import { Switch } from "@appsimple/ui";
import { BellRing } from "lucide-react";

export function InAppAlertsPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6" data-testid="page-in-app-alerts">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">In-App Alerts</h1>
        <p className="text-muted-foreground">Configure the UI behavior for toast notifications and the notification bell.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-primary" />
            Notification Behavior
          </CardTitle>
          <CardDescription>Control how alerts are rendered on top of the generic Gateway events.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="flex items-center justify-between p-4 border rounded-md">
            <div className="space-y-0.5">
              <span className="font-medium">Enable Toast Notifications</span>
              <p className="text-sm text-muted-foreground">Pop up a toast at the bottom-right corner when a real-time event occurs.</p>
            </div>
            <Switch defaultChecked data-testid="switch-toast-notifications" />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-md">
            <div className="space-y-0.5">
              <span className="font-medium">Enable Notification Bell</span>
              <p className="text-sm text-muted-foreground">Keep a historical list of alerts in a bell icon drop-down located in the app header.</p>
            </div>
            <Switch defaultChecked data-testid="switch-notification-bell" />
          </div>
          
          <div className="flex items-center justify-between p-4 border rounded-md">
            <div className="space-y-0.5">
              <span className="font-medium">Require User Dismissal</span>
              <p className="text-sm text-muted-foreground">Toasts will not auto-hide after 5 seconds. The user must manually 'X' them out.</p>
            </div>
            <Switch data-testid="switch-require-dismissal" />
          </div>
        </CardContent>
        <CardFooter className="border-t pt-6 bg-muted/20 justify-end">
          <Button data-testid="btn-save-alert-settings">Save Settings</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
