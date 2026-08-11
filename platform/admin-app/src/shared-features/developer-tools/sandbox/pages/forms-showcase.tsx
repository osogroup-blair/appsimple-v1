import { useState } from "react";
import { JsonEditor } from "../components/json-editor";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { 
  Input, 
  Label, 
  Switch, 
  Checkbox, 
  RadioGroup, 
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Separator,
  Button,
  Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
  Calendar
} from "@appsimple/ui";

const formSchema = z.object({
  username: z.string().min(2, {
    message: "Username must be at least 2 characters.",
  }),
});

const INITIAL_JSON_DATA = {
  app_config: {
    telemetry: true,
    ports: [8080, 5173, 4000],
    gateway: {
      url: "https://api.example.com",
      timeout_ms: 5000,
      retries: 3,
      healthCheck: {
        enabled: true,
        path: "/healthz"
      }
    }
  },
  database: {
    host: "localhost",
    user: "postgres",
    ssl: false
  }
};

export function FormsShowcase() {
  const [jsonConfig, setJsonConfig] = useState<any>(INITIAL_JSON_DATA);
  const [date, setDate] = useState<Date | undefined>(new Date());

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    console.log("Form submitted:", values);
  }

  return (
    <div className="space-y-10 pb-10" data-testid="page-forms-showcase">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Forms & Inputs</h1>
        <p className="text-muted-foreground mt-2">Data gathering elements, toggles, and complex editors.</p>
      </div>

      <Separator />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight">Recursive JSON Editor</h2>
          <Button variant="outline" size="sm" onClick={() => console.log("Current JSON State:", jsonConfig)}>Log State</Button>
        </div>
        <p className="text-sm text-muted-foreground max-w-3xl">
          An inline interactive JSON tree rendered using Accordions. Handles nested strings, numbers, and booleans automatically up to a provided max depth.
        </p>
        <div className="mt-4 p-4 border rounded-xl bg-muted/10">
          <JsonEditor 
            data={jsonConfig} 
            onChange={setJsonConfig} 
            rootName="System Configuration" 
            maxDepth={4}
          />
        </div>
      </section>

      <Separator />

      <section className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Text Inputs</h2>
          
          <div className="grid w-full max-w-sm items-center gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input type="email" id="email" placeholder="Email" data-testid="input-email" />
          </div>

          <div className="grid w-full max-w-sm items-center gap-1.5 mt-4">
            <Label htmlFor="picture">Picture</Label>
            <Input id="picture" type="file" data-testid="input-picture" />
          </div>

          <div className="grid w-full max-w-sm items-center gap-1.5 mt-4">
            <Label htmlFor="disabled">Disabled</Label>
            <Input disabled type="email" id="disabled" placeholder="Email" data-testid="input-disabled" />
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Textarea</h2>
          <div className="grid w-full gap-1.5">
            <Label htmlFor="message">Your message</Label>
            <Textarea placeholder="Type your message here." id="message" data-testid="textarea-message" />
            <p className="text-sm text-muted-foreground">
              Your message will be copied to the support team.
            </p>
          </div>
        </div>
      </section>

      <Separator />

      <section className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Selects</h2>
          <div className="w-full max-w-xs">
            <Select>
              <SelectTrigger data-testid="select-theme">
                <SelectValue placeholder="Theme" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Switches</h2>
          <div className="flex items-center space-x-2">
            <Switch id="airplane-mode" data-testid="switch-airplane-mode" />
            <Label htmlFor="airplane-mode">Airplane Mode</Label>
          </div>
        </div>
      </section>

      <Separator />

      <section className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Checkboxes</h2>
          <div className="items-top flex space-x-2">
            <Checkbox id="terms1" data-testid="checkbox-terms" />
            <div className="grid gap-1.5 leading-none">
              <Label htmlFor="terms1">
                Accept terms and conditions
              </Label>
              <p className="text-sm text-muted-foreground">
                You agree to our Terms of Service and Privacy Policy.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Radio Groups</h2>
          <RadioGroup defaultValue="comfortable" data-testid="radio-group-comfort">
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="default" id="r1" />
              <Label htmlFor="r1">Default</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="comfortable" id="r2" />
              <Label htmlFor="r2">Comfortable</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="compact" id="r3" />
              <Label htmlFor="r3">Compact</Label>
            </div>
          </RadioGroup>
        </div>
      </section>

      <Separator />

      <section className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">React Hook Form</h2>
          <div className="p-4 border rounded-md">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-hook-example">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input placeholder="shadcn" {...field} data-testid="input-hook-username" />
                      </FormControl>
                      <FormDescription>
                        This is your public display name.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" data-testid="btn-hook-submit">Submit</Button>
              </form>
            </Form>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Calendar</h2>
          <div className="p-4 border rounded-md flex justify-center bg-card">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              className="rounded-md border shadow"
            />
          </div>
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Command Palette</h2>
        <div className="border rounded-md shadow-sm max-w-[450px]">
          <Command>
            <CommandInput placeholder="Type a command or search..." data-testid="input-command-palette" />
            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>
              <CommandGroup heading="Suggestions">
                <CommandItem>Calendar</CommandItem>
                <CommandItem>Search Emoji</CommandItem>
                <CommandItem>Calculator</CommandItem>
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup heading="Settings">
                <CommandItem>Profile</CommandItem>
                <CommandItem>Billing</CommandItem>
                <CommandItem>Settings</CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </div>
      </section>

    </div>
  );
}
