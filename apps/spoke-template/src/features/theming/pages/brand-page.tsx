import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@appsimple/ui";
import { Button, Input, Label, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Badge } from "@appsimple/ui";
import { toast } from "sonner";
import { useThemeEngine } from "../../../app/providers/theme-provider";
import { Droplet, Type, Square } from "lucide-react";

export function BrandPage() {
  const { config, refreshTheme, previewTheme } = useThemeEngine();

  const [primaryColor, setPrimaryColor] = useState("#000000");
  const [accentColor, setAccentColor] = useState("#4f46e5");
  const [fontFamily, setFontFamily] = useState("Inter");
  const [borderRadius, setBorderRadius] = useState("0.5rem");
  const [isSaving, setIsSaving] = useState(false);

  // Sync initial state
  useEffect(() => {
    if (config) {
      setPrimaryColor(config.primaryColor || "#000000");
      setAccentColor(config.accentColor || "#4f46e5");
      setFontFamily(config.fontFamily || "Inter");
      setBorderRadius(config.borderRadius || "0.5rem");
    }
  }, [config]);

  // Push Live Preview to ThemeEngine Context
  useEffect(() => {
    previewTheme({ primaryColor, accentColor, fontFamily, borderRadius });
    return () => previewTheme(null); // Return to default on unmount
  }, [primaryColor, accentColor, fontFamily, borderRadius, previewTheme]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/theme?applicationId=spoke-template", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ primaryColor, accentColor, fontFamily, borderRadius })
      });
      
      if (!res.ok) throw new Error("Failed to save theme");
      
      toast.success("Theme tokens published globally!");
      refreshTheme();
    } catch (err: any) {
      toast.error(err.message || "Failed to save theme");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-6 max-w-7xl mx-auto h-[calc(100vh-4rem)]">
      
      {/* LEFT: Configuration Panel */}
      <div className="flex-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Brand Studio</h1>
          <p className="text-muted-foreground">Adjust visual tokens and instantly preview how they affect application components.</p>
        </div>

        <Card className="border-primary/20 bg-card/50">
          <CardHeader>
             <CardTitle className="flex items-center gap-2"><Droplet className="w-5 h-5 text-primary" /> Colors</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Primary Brand Color</Label>
              <div className="flex gap-4 items-center">
                <Input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-16 h-12 p-1 cursor-pointer" />
                <Input type="text" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="font-mono uppercase flex-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-card/50">
          <CardHeader>
             <CardTitle className="flex items-center gap-2"><Type className="w-5 h-5 text-primary" /> Typography</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Global Font Family</Label>
              <Select value={fontFamily} onValueChange={setFontFamily}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a font..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Inter">Inter (Default)</SelectItem>
                  <SelectItem value="Roboto">Roboto</SelectItem>
                  <SelectItem value="Outfit">Outfit</SelectItem>
                  <SelectItem value="Geist">Geist</SelectItem>
                  <SelectItem value="system-ui">System UI</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-card/50">
          <CardHeader>
             <CardTitle className="flex items-center gap-2"><Square className="w-5 h-5 text-primary" /> Geometry</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Border Radius Scale</Label>
              <Select value={borderRadius} onValueChange={setBorderRadius}>
                <SelectTrigger>
                  <SelectValue placeholder="Select border radius..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0rem">Sharp (0px)</SelectItem>
                  <SelectItem value="0.25rem">Subtle (4px)</SelectItem>
                  <SelectItem value="0.5rem">Standard (8px)</SelectItem>
                  <SelectItem value="1rem">Rounded (16px)</SelectItem>
                  <SelectItem value="9999px">Pill (Max)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
          <CardFooter className="pt-6 border-t mt-4">
            <Button onClick={handleSave} className="w-full" disabled={isSaving}>
              {isSaving ? "Publishing..." : "Publish Theme Tokens"}
            </Button>
          </CardFooter>
        </Card>

      </div>

      {/* RIGHT: Live Preview Canvas */}
      <div className="flex-[1.5] border rounded-xl bg-background shadow-inner overflow-hidden flex flex-col relative">
         <div className="absolute top-4 right-4 z-10">
            <Badge variant="outline" className="bg-background/80 backdrop-blur">Live Preview</Badge>
         </div>
         
         <div className="flex-1 bg-muted/20 p-8 flex items-center justify-center overflow-auto pointer-events-none">
            {/* Dummy Dashboard UI */}
            <div className="w-full max-w-lg space-y-6">
                <Card className="shadow-lg border-primary/10">
                   <CardHeader className="border-b bg-muted/30 pb-4">
                      <div className="flex items-center justify-between">
                         <div>
                            <CardTitle className="text-xl">Welcome to {fontFamily}</CardTitle>
                            <CardDescription>This is how your selected typeface feels.</CardDescription>
                         </div>
                         <Button size="sm">Primary Action</Button>
                      </div>
                   </CardHeader>
                   <CardContent className="pt-6 space-y-4">
                      <div className="flex gap-4">
                         <div className="w-12 h-12 bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg rounded-[var(--radius)]">
                           Aa
                         </div>
                         <div>
                            <h4 className="font-semibold text-lg text-primary">Heading Example</h4>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                               This paragraph text utilizes the <code>{fontFamily}</code> font family. 
                               The card borders use a <code>{borderRadius}</code> radius setting.
                            </p>
                         </div>
                      </div>
                      
                      <div className="space-y-2 pt-4">
                         <Label>Interactive Input</Label>
                         <Input placeholder="Focus me to see the ring color..." className="focus-visible:ring-primary" />
                      </div>
                   </CardContent>
                   <CardFooter className="bg-muted/10 border-t flex justify-between pt-4">
                       <Button variant="ghost">Cancel</Button>
                       <Button variant="default">Submit Payment</Button>
                   </CardFooter>
                </Card>

                <div className="flex gap-4 flex-wrap">
                   <Badge className="bg-primary text-primary-foreground">Primary Badge</Badge>
                   <Badge variant="secondary">Secondary Badge</Badge>
                   <Badge variant="outline" className="text-primary border-primary">Outline Badge</Badge>
                </div>
            </div>
         </div>
      </div>

    </div>
  );
}
