import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@appsimple/ui";
import {
  Blocks,
  Bot,
  GitBranch,
  Palette,
  ArrowRight,
  Sparkles,
  Shield,
  Zap,
} from "lucide-react";
import { APP_ID } from "../../../config/env";
import { useAuth } from "@appsimple/shared-features";

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  const { data: cmsData } = useQuery({
    queryKey: ["public-cms-data"],
    queryFn: async () => {
      const res = await fetch("/api/public/cms", {
        headers: { "x-tenant-id": "tenant-acme", "x-app-source": APP_ID },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    staleTime: 60 * 1000,
  });

  const appName = cmsData?.appName || "Platform";

  const features = [
    {
      icon: Blocks,
      title: "No-Code Page Builder",
      description:
        "Build dynamic, data-driven pages with a visual builder. Drag blocks, bind data, and publish instantly.",
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      icon: Bot,
      title: "AI Agents",
      description:
        "Deploy intelligent agents that automate workflows, answer questions, and operate across your data.",
      color: "text-violet-500",
      bg: "bg-violet-500/10",
    },
    {
      icon: GitBranch,
      title: "Workflow Automation",
      description:
        "Chain LLM calls, API triggers, and conditional logic into deterministic automation pipelines.",
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
    },
    {
      icon: Palette,
      title: "Theming & Branding",
      description:
        "Customize every aspect of your application's look and feel with a real-time brand studio.",
      color: "text-amber-500",
      bg: "bg-amber-500/10",
    },
  ];

  const stats = [
    { label: "Uptime SLA", value: "99.9%" },
    { label: "Data Encryption", value: "AES-256" },
    { label: "API Latency", value: "<50ms" },
    { label: "SOC 2", value: "Compliant" },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)]">
      {/* ─── Hero Section ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* Gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/3 pointer-events-none" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/3 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              Enterprise Application Platform
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]">
              Build applications.{" "}
              <span className="text-primary">Ship faster.</span>
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-2xl">
              {appName} gives you a no-code page builder, AI agents, workflow
              automation, and dynamic data objects — all in one platform.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              {isAuthenticated ? (
                <Button size="lg" asChild className="gap-2 text-base px-6 py-3 h-auto shadow-lg shadow-primary/20">
                  <Link to="/admin">
                    Go to Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button size="lg" asChild className="gap-2 text-base px-6 py-3 h-auto shadow-lg shadow-primary/20">
                    <Link to="/auth/login">
                      Get Started Free
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild className="text-base px-6 py-3 h-auto">
                    <Link to="/admin">View Demo</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Features Grid ────────────────────────────────────────── */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Everything you need to build and ship
            </h2>
            <p className="mt-3 text-lg text-muted-foreground max-w-2xl mx-auto">
              From page design to AI-powered automation — a complete toolkit for modern
              application teams.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group relative bg-card border rounded-xl p-6 hover:shadow-lg hover:border-primary/20 transition-all duration-300 hover:-translate-y-0.5"
              >
                <div
                  className={`w-12 h-12 rounded-xl ${feature.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
                >
                  <feature.icon className={`w-6 h-6 ${feature.color}`} />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Trust Bar ────────────────────────────────────────────── */}
      <section className="py-16 border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Shield className="w-4 h-4" />
              Enterprise-Grade Security & Performance
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 max-w-3xl mx-auto">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-2xl font-bold text-foreground">
                  {stat.value}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Banner ───────────────────────────────────────────── */}
      <section className="py-20 bg-primary/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 text-primary mb-4">
            <Zap className="w-5 h-5" />
            <span className="text-sm font-medium">Ready to get started?</span>
          </div>
          <h2 className="text-3xl font-bold text-foreground mb-4">
            Start building today
          </h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
            No credit card required. Set up your workspace in under 2 minutes.
          </p>
          <Button size="lg" asChild className="gap-2 text-base px-8 py-3 h-auto shadow-lg shadow-primary/20">
            <Link to={isAuthenticated ? "/admin" : "/auth/login"}>
              {isAuthenticated ? "Open Dashboard" : "Start Free Trial"}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* ─── Footer ───────────────────────────────────────────────── */}
      <footer className="border-t py-8 bg-card/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} {appName}. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Link to="#" className="hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link to="#" className="hover:text-foreground transition-colors">
              Terms
            </Link>
            <Link to="#" className="hover:text-foreground transition-colors">
              Support
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
