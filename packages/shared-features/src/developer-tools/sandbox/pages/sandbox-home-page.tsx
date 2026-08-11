import { Link } from "react-router-dom";
import { 
  Card, CardDescription, CardHeader, CardTitle, 
  Button, 
  Badge 
} from "@appsimple/ui";
import { 
  BoxSelect, 
  FormInput, 
  MessageSquareWarning, 
  Component, 
  Sparkles,
  Blocks,
  LayoutList,
  Share2,
  ChevronRight,
  BookOpen
} from "lucide-react";

export function SandboxHomePage() {
  const sections = [
    {
      title: "Primitives",
      description: "Core atomic building blocks like Buttons, Badges, and Avatars.",
      icon: BoxSelect,
      href: "/sandbox",
      color: "text-blue-500",
      bg: "bg-blue-500/10"
    },
    {
      title: "Forms",
      description: "Inputs, textareas, selects, and React Hook Form integraton.",
      icon: FormInput,
      href: "/sandbox/forms",
      color: "text-green-500",
      bg: "bg-green-500/10"
    },
    {
      title: "Feedback & Overlays",
      description: "Modals, dialogs, slide-out sheets, and toast notifications.",
      icon: MessageSquareWarning,
      href: "/sandbox/feedback",
      color: "text-amber-500",
      bg: "bg-amber-500/10"
    },
    {
      title: "Feature Layouts",
      description: "Full-page component compositions creating complete screens.",
      icon: Component,
      href: "/sandbox/feature-layouts",
      color: "text-purple-500",
      bg: "bg-purple-500/10"
    },
    {
      title: "UX Polish",
      description: "Framer Motion transitions, layout animations, and micro-interactions.",
      icon: Sparkles,
      href: "/sandbox/animations",
      color: "text-pink-500",
      bg: "bg-pink-500/10"
    },
    {
      title: "Complex Blocks",
      description: "Pre-assembled generic structures like Metric Cards and Error States.",
      icon: Blocks,
      href: "/sandbox/complex",
      color: "text-indigo-500",
      bg: "bg-indigo-500/10"
    },
    {
      title: "Data Views",
      description: "TanStack data tables, list arrays, and recursive object viewers.",
      icon: LayoutList,
      href: "/sandbox/data-views",
      color: "text-cyan-500",
      bg: "bg-cyan-500/10"
    },
    {
      title: "Shared State",
      description: "Multi-step complex UI orchestrations via global Context.",
      icon: Share2,
      href: "/sandbox/state",
      color: "text-orange-500",
      bg: "bg-orange-500/10"
    }
  ];

  return (
    <div className="space-y-10 pb-10 max-w-5xl">
      <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
        <div>
          <Badge variant="outline" className="mb-2">v2.0 Developer Sandbox</Badge>
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-4">
            Component Library
          </h1>
          <p className="text-lg text-muted-foreground mt-2 max-w-2xl">
            A comprehensive, interactive showcase of the internal design system. 
            Browse primitives, complex data views, structural compositions, and UX patterns.
          </p>
        </div>
        <Button variant="secondary" className="shrink-0 group">
          <BookOpen className="mr-2 h-4 w-4" /> View Documentation
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sections.map((section, idx) => (
          <Link key={idx} to={section.href}>
            <Card className="h-full hover:border-primary/50 transition-all hover:shadow-md group cursor-pointer">
              <CardHeader>
                <div className={`h-12 w-12 rounded-lg ${section.bg} ${section.color} flex items-center justify-center mb-4`}>
                  <section.icon className="h-6 w-6" />
                </div>
                <CardTitle className="flex items-center justify-between">
                  {section.title}
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors group-hover:translate-x-1" />
                </CardTitle>
                <CardDescription className="pt-2">{section.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
