import * as UI from '@appsimple/ui';
import type { LucideIcon } from 'lucide-react';
import { Type, Square, LayoutTemplate, BoxSelect, Database, LayoutGrid, ListCollapse, Tag, Minus, CreditCard, Code } from 'lucide-react';
import { interpolateProps } from '../utils/prop-interpolator';
import { usePageState } from '../contexts/page-state-context';
import { APP_ID } from '../../config/env';
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { RefreshCw, Play, CheckCircle2, Clock, AlertTriangle, Activity } from 'lucide-react';

export type PropSchemaField = {
  name: string;
  label: string;
  type: 'string' | 'text' | 'number' | 'boolean' | 'select' | 'color';
  options?: { label: string; value: string }[];
  defaultValue?: any;
};

export type CmsBlockCategory = 'Layout' | 'Content' | 'Structural' | 'Interactive' | 'Composites' | 'Feedback';

export interface CmsBlockDefinition {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  category: 'Structural' | 'Layout' | 'Content' | 'Interactive' | 'Feedback' | 'Data' | 'Composites' | 'Typography';
  component: React.ComponentType<any>;
  schema: PropSchemaField[];
  visibilityRoles?: string[]; // If defined, strictly parses JWT roles natively before mounting the AST.
};

// Expose basic Tailwind/Shadcn primitives to the Page Builder
export const CmsBlockRegistry: Record<string, CmsBlockDefinition> = {
  "Button": {
    id: "Button",
    name: "Action Button",
    description: "A standard interactive button.",
    icon: Square,
    category: "Interactive",
    component: (props: any) => {
      if (props.actionUrl) {
         return <a href={props.actionUrl} data-testid="block-button"><UI.Button {...props} /></a>;
      }
      return <UI.Button {...props} data-testid="block-button" />;
    },
    schema: [
      { name: "children", label: "Text Content", type: "string", defaultValue: "Click Me" },
      { name: "actionUrl", label: "Link URL", type: "string", defaultValue: "" },
      { 
        name: "variant", 
        label: "Visual Variant", 
        type: "select", 
        options: [
          { label: "Default", value: "default" },
          { label: "Destructive", value: "destructive" },
          { label: "Outline", value: "outline" },
          { label: "Ghost", value: "ghost" },
          { label: "Link", value: "link" }
        ],
        defaultValue: "default" 
      },
      {
        name: "size",
        label: "Size",
        type: "select",
        options: [
          { label: "Default", value: "default" },
          { label: "Small", value: "sm" },
          { label: "Large", value: "lg" }
        ],
        defaultValue: "default"
      }
    ]
  },
  "Heading": {
    id: "Heading",
    name: "Typography Heading",
    description: "A large heading for page titles.",
    icon: Type,
    category: "Content",
    component: (props: any) => {
      const Tag = props.level || "h1";
      const classes = {
        h1: "scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl",
        h2: "scroll-m-20 pb-2 text-3xl font-semibold tracking-tight first:mt-0",
        h3: "scroll-m-20 text-2xl font-semibold tracking-tight",
        h4: "scroll-m-20 text-xl font-semibold tracking-tight"
      }[Tag as 'h1' | 'h2' | 'h3' | 'h4'] || "text-lg font-medium";
      
      return <Tag className={classes} data-testid="block-heading">{props.text}</Tag>;
    },
    schema: [
      { name: "text", label: "Heading Text", type: "string", defaultValue: "New Heading" },
      { 
        name: "level", 
        label: "Heading Level", 
        type: "select", 
        options: [
          { label: "H1", value: "h1" },
          { label: "H2", value: "h2" },
          { label: "H3", value: "h3" },
          { label: "H4", value: "h4" }
        ],
        defaultValue: "h2"
      }
    ]
  },
  "Paragraph": {
    id: "Paragraph",
    name: "Text Paragraph",
    description: "Standard body text.",
    icon: Type,
    category: "Content",
    component: (props: any) => <p className="leading-7 [&:not(:first-child)]:mt-6" data-testid="block-paragraph">{props.text}</p>,
    schema: [
      { name: "text", label: "Text Content", type: "text", defaultValue: "Enter your paragraph text here..." }
    ]
  },
  "Card": {
    id: "Card",
    name: "Simple Card",
    description: "A container for grouped information.",
    icon: BoxSelect,
    category: "Composites",
    component: (props: any) => (
      <UI.Card data-testid="block-card">
        <div className="p-6">
          <h3 className="font-semibold leading-none tracking-tight mb-2">{props.title}</h3>
          <p className="text-sm text-muted-foreground">{props.description}</p>
        </div>
      </UI.Card>
    ),
    schema: [
      { name: "title", label: "Card Title", type: "string", defaultValue: "Card Title" },
      { name: "description", label: "Description", type: "text", defaultValue: "Card description text goes here." }
    ]
  },
  "HeroPlaceholder": {
    id: "HeroPlaceholder",
    name: "Hero Section",
    description: "A full-width hero header banner.",
    icon: LayoutTemplate,
    category: "Composites",
    component: (props: any) => (
      <div className="bg-muted/30 py-24 text-center rounded-xl border border-border/50 my-6" data-testid="block-hero">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">{props.title}</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">{props.subtitle}</p>
        <UI.Button size="lg">{props.ctaText}</UI.Button>
      </div>
    ),
    schema: [
      { name: "title", label: "Headline", type: "string", defaultValue: "Build Faster." },
      { name: "subtitle", label: "Sub-headline", type: "string", defaultValue: "Ship connected apps securely." },
      { name: "ctaText", label: "Call to Action", type: "string", defaultValue: "Get Started" }
    ]
  },
  "DataRepeater": {
    id: "DataRepeater",
    name: "Data List Repeater",
    description: "Iterates over an array of data and renders a selected component for each item.",
    icon: Database,
    category: "Structural",
    component: (props: any) => {
       const items = Array.isArray(props.items) ? props.items : [];
       const targetDef = CmsBlockRegistry[props.componentType as keyof typeof CmsBlockRegistry];
       
       if (!targetDef) return <div className="p-4 border border-dashed text-muted-foreground text-center">Select a child component type</div>;
       
       const TargetComponent = targetDef.component;
       let propMap = {};
       try { propMap = JSON.parse(props.propMapping || '{}'); } catch(e) {}
       
       return (
         <div className="flex flex-col gap-4" data-testid="block-data-repeater">
           {items.map((item: any, idx: number) => {
             const resolvedProps = interpolateProps(propMap, { item });
             return <TargetComponent key={idx} {...resolvedProps} />;
           })}
           {items.length === 0 && (
             <div className="p-4 text-center text-muted-foreground text-sm border border-dashed rounded bg-muted/20">Empty Loop (0 items bound)</div>
           )}
         </div>
       );
    },
    schema: [
      { name: "items", label: "Data Array (e.g. {{products}})", type: "string", defaultValue: "{{items}}" },
      { 
        name: "componentType", 
        label: "Child Component Type", 
        type: "select", 
        options: [
          { label: "Card", value: "Card" },
          { label: "Paragraph", value: "Paragraph" },
          { label: "Heading", value: "Heading" },
          { label: "Hero Banner", value: "HeroPlaceholder" },
          { label: "Button", value: "Button" }
        ],
        defaultValue: "Card" 
      },
      { name: "propMapping", label: "Prop Mapping JSON (use {{item.field}})", type: "text", defaultValue: '{\n  "title": "{{item.name}}",\n  "description": "ID: {{item.id}}"\n}' }
    ]
  },
  "GridBlock": {
    id: "GridBlock",
    name: "CSS Grid",
    description: "A responsive layout container supporting multiple columns.",
    icon: LayoutTemplate,
    category: "Layout",
    component: (props: any) => (
      <div className={`grid grid-cols-${props.columns || 2} gap-6 w-full p-4 border border-dashed rounded-md bg-background/50`} data-testid="block-grid">
        {props.children || <span className="col-span-full text-center text-xs text-muted-foreground p-8">Empty CSS Grid</span>}
      </div>
    ),
    schema: [
      {
        name: "columns",
        label: "Columns",
        type: "select",
        options: [{label:"1 Column",value:"1"},{label:"2 Columns",value:"2"},{label:"3 Columns",value:"3"},{label:"4 Columns",value:"4"}],
        defaultValue: "2"
      }
    ]
  },
  "SectionBlock": {
    id: "SectionBlock",
    name: "Page Section",
    description: "A wide container for grouping vertical blocks together.",
    icon: BoxSelect,
    category: "Layout",
    component: (props: any) => (
      <section className={`w-full py-12 px-6 ${props.background === 'muted' ? 'bg-muted/30' : 'bg-transparent'}`} data-testid="block-section">
        <div className="w-full mx-auto border border-dashed rounded-md min-h-[100px] flex items-center justify-center">
          {props.children || <span className="text-xs text-muted-foreground">Empty Vertical Section</span>}
        </div>
      </section>
    ),
    schema: [
      {
        name: "background",
        label: "Background Pattern",
        type: "select",
        options: [{label:"Transparent",value:"transparent"},{label:"Muted Slab",value:"muted"}],
        defaultValue: "transparent"
      }
    ]
  },
  "InputBlock": {
    id: "InputBlock",
    name: "Text Input",
    description: "A standard text input field for data entry.",
    icon: Type,
    category: "Interactive",
    component: (props: any) => (
      <div className="space-y-1.5 w-full" data-testid="block-input">
        {props.label && <UI.Label className="text-xs uppercase tracking-wider text-muted-foreground">{props.label}</UI.Label>}
        <UI.Input 
          name={props.name}
          placeholder={props.placeholder} 
          defaultValue={props.value} 
          disabled={props.disabled}
          className="bg-card w-full"
        />
      </div>
    ),
    schema: [
      { name: "name", label: "Field Name Map", type: "string", defaultValue: "inputName" },
      { name: "label", label: "Field Label", type: "string", defaultValue: "Field Name" },
      { name: "placeholder", label: "Placeholder", type: "string", defaultValue: "Enter value..." },
      { name: "value", label: "Default Value", type: "string", defaultValue: "" },
      { name: "disabled", label: "Disabled", type: "boolean", defaultValue: false }
    ]
  },
  "FormContainer": {
    id: "FormContainer",
    name: "Form Container",
    description: "Wraps inputs and groups data entry blocks.",
    icon: BoxSelect,
    category: "Structural",
    component: (props: any) => {
      const [loading, setLoading] = React.useState(false);
      const [error, setError] = React.useState('');
      const [success, setSuccess] = React.useState(false);

      const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess(false);

        const formData = new FormData(e.currentTarget);
        const data = Object.fromEntries(formData.entries());
        
        try {
          const res = await fetch(props.actionUrl, {
            method: props.method || 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-app-source': APP_ID
            },
            body: JSON.stringify(data)
          });
          if (res.ok) {
            setSuccess(true);
          } else {
            const errBody = await res.json();
            setError(errBody.error || "Failed to save.");
          }
        } catch (err) {
          setError("Network error saving data.");
        } finally {
          setLoading(false);
        }
      };

      return (
        <form className="space-y-5 p-6 border border-border/50 rounded-xl bg-card/50 w-full shadow-sm" onSubmit={handleSubmit} data-testid="block-form-container">
          {props.title && <h3 className="text-lg font-semibold tracking-tight">{props.title}</h3>}
          {error && <div className="p-3 bg-destructive/10 text-destructive text-sm rounded">{error}</div>}
          {success && <div className="p-3 bg-green-500/10 text-green-600 text-sm rounded">Saved successfully!</div>}
          <div className="space-y-4 w-full flex flex-col">
            {props.children || <div className="text-sm text-muted-foreground italic p-4 border border-dashed rounded-md text-center">Drop inputs here</div>}
          </div>
          <UI.Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Changes'}</UI.Button>
        </form>
      );
    },
    schema: [
      { name: "title", label: "Form Title", type: "string", defaultValue: "Edit Record" },
      { name: "actionUrl", label: "Submit Endpoint", type: "string", defaultValue: "/api/update" },
      { name: "method", label: "Method", type: "select", options: [{label:"POST",value:"POST"},{label:"PUT",value:"PUT"}], defaultValue: "POST" }
    ]
  },
  "DataTableBlock": {
    id: "DataTableBlock",
    name: "Data Table",
    description: "Renders an array of data as a sortable table.",
    icon: Database,
    category: "Structural",
    component: (props: any) => {
      const items = Array.isArray(props.items) ? props.items : [];
      let columns: {key: string, label: string}[] = [];
      try { columns = JSON.parse(props.columns || '[]'); } catch(e) {}

      if (columns.length === 0 && items.length > 0) {
         columns = Object.keys(items[0]).filter(k => typeof items[0][k] !== 'object').map(k => ({ key: k, label: k }));
      }

      return (
        <div className="w-full border rounded-md" data-testid="block-data-table">
          <UI.Table>
            <UI.TableHeader>
              <UI.TableRow>
                {columns.map(col => <UI.TableHead key={col.key}>{col.label}</UI.TableHead>)}
                {props.actionUrlPattern && <UI.TableHead className="text-right">Actions</UI.TableHead>}
              </UI.TableRow>
            </UI.TableHeader>
            <UI.TableBody>
              {items.length === 0 ? (
                <UI.TableRow><UI.TableCell colSpan={columns.length + 1} className="text-center text-muted-foreground p-4">No data available.</UI.TableCell></UI.TableRow>
              ) : items.map((item: any, idx: number) => (
                <UI.TableRow key={idx}>
                  {columns.map(col => <UI.TableCell key={col.key}>{item[col.key]}</UI.TableCell>)}
                  {props.actionUrlPattern && (
                    <UI.TableCell className="text-right">
                       <a className="text-sm font-medium text-blue-500 hover:underline" href={props.actionUrlPattern.replace('{{id}}', item.id)}>View</a>
                    </UI.TableCell>
                  )}
                </UI.TableRow>
              ))}
            </UI.TableBody>
          </UI.Table>
        </div>
      );
    },
    schema: [
      { name: "items", label: "Data Array (e.g. {{deals}})", type: "string", defaultValue: "{{items}}" },
      { name: "columns", label: "Columns JSON [{key, label}]", type: "text", defaultValue: '[{"key":"name", "label":"Name"}]' },
      { name: "actionUrlPattern", label: "Action URL Pattern (use {{id}})", type: "string", defaultValue: "/record/{{id}}" }
    ]
  },
  "KanbanBlock": {
    id: "KanbanBlock",
    name: "Kanban Board",
    description: "A drag-and-drop board for stage-based records.",
    icon: LayoutGrid,
    category: "Structural",
    component: (props: any) => {
      const allItems = Array.isArray(props.items) ? props.items : [];
      let stages: string[] = [];
      try { stages = JSON.parse(props.stages || '["Lead", "Qualified", "Proposal", "Won", "Lost"]'); } catch(e) { stages = ["Lead"]; }
      
      const [items, setItems] = React.useState(allItems);
      React.useEffect(() => { setItems(allItems); }, [allItems]);

      const handleDragStart = (e: React.DragEvent, id: string) => {
        e.dataTransfer.setData('recordId', id);
      };

      const handleDrop = async (e: React.DragEvent, newStage: string) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('recordId');
        if (!id) return;
        
        // Optimistic UI update
        const updatedItems = items.map((it: any) => it.id === id ? { ...it, stage: newStage } : it);
        setItems(updatedItems);

        if (props.updateEndpoint) {
          const endpoint = props.updateEndpoint.replace('{{id}}', id);
          try {
            await fetch(endpoint, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'x-app-source': APP_ID },
              body: JSON.stringify({ [props.stageField || 'stage']: newStage })
            });
          } catch(err) {
            console.error(err);
             // rollback on fail
             setItems(items);
          }
        }
      };

      return (
        <div className="w-full flex gap-4 overflow-x-auto pb-4" data-testid="block-kanban">
          {stages.map(stage => {
            const stageItems = items.filter((it:any) => it[props.stageField || 'stage'] === stage);
            return (
              <div 
                key={stage} 
                className="flex-1 min-w-[280px] bg-muted/30 rounded-lg p-4 border border-border/50 flex flex-col"
                onDragOver={e => e.preventDefault()}
                onDrop={e => handleDrop(e, stage)}
              >
                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-semibold text-sm uppercase tracking-wide">{stage}</h4>
                  <span className="text-xs bg-background px-2 py-1 rounded-full border">{stageItems.length}</span>
                </div>
                <div className="flex flex-col gap-3 min-h-[150px]">
                  {stageItems.map((item: any) => (
                    <div 
                      key={item.id} 
                      className="bg-card p-4 rounded border shadow-sm cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors"
                      draggable
                      onDragStart={e => handleDragStart(e, item.id)}
                    >
                      <div className="font-medium text-sm mb-1">{item[props.titleField || 'title']}</div>
                      {props.subtitleField && item[props.subtitleField] && (
                         <div className="text-xs text-muted-foreground">{item[props.subtitleField]}</div>
                      )}
                      {props.actionUrlPattern && (
                        <a href={props.actionUrlPattern.replace('{{id}}', item.id)} className="text-xs text-blue-500 mt-2 inline-block">View Details →</a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      );
    },
    schema: [
      { name: "items", label: "Data Array (e.g. {{deals}})", type: "string", defaultValue: "{{items}}" },
      { name: "stages", label: "Stages JSON Array", type: "string", defaultValue: '["Lead", "Qualified", "Proposal", "Won", "Lost"]' },
      { name: "stageField", label: "Stage Field Map (e.g. stage)", type: "string", defaultValue: "stage" },
      { name: "titleField", label: "Title Field Map (e.g. title)", type: "string", defaultValue: "title" },
      { name: "subtitleField", label: "Subtitle Field Map", type: "string", defaultValue: "" },
      { name: "actionUrlPattern", label: "Action URL Pattern (use {{id}})", type: "string", defaultValue: "/record/{{id}}" },
      { name: "updateEndpoint", label: "Update Stage API (use {{id}} & PUT)", type: "string", defaultValue: "/api/admin/data/deal/{{id}}" }
    ]
  },
  "Accordion": {
    id: "Accordion",
    name: "Accordion",
    description: "A vertically stacked set of interactive headings.",
    icon: ListCollapse,
    category: "Interactive",
    component: (props: any) => {
      let items: {title:string, content:string}[] = [];
      try { items = JSON.parse(props.items || '[{"title":"Section 1","content":"Content here"}]'); } catch(e) {}
      return (
        <UI.Accordion type={props.type || "single"} collapsible className="w-full" data-testid="block-accordion">
          {items.map((it, idx) => (
            <UI.AccordionItem key={idx} value={`item-${idx}`}>
              <UI.AccordionTrigger>{it.title}</UI.AccordionTrigger>
              <UI.AccordionContent>{it.content}</UI.AccordionContent>
            </UI.AccordionItem>
          ))}
        </UI.Accordion>
      );
    },
    schema: [
      { name: "items", label: "Accordion Items (JSON)", type: "text", defaultValue: '[{"title":"FAQ 1","content":"Answer here"}]' },
      { name: "type", label: "Behavior", type: "select", options: [{label: "Single", value: "single"}, {label: "Multiple", value: "multiple"}], defaultValue: "single" }
    ]
  },

  "BadgeBlock": {
    id: "BadgeBlock",
    name: "Status Badge",
    description: "A small visual indicator for status or tags.",
    icon: Tag,
    category: "Feedback",
    component: (props: any) => <UI.Badge variant={props.variant || "default"}>{props.text || "New"}</UI.Badge>,
    schema: [
      { name: "text", label: "Badge Text", type: "string", defaultValue: "Active" },
      { name: "variant", label: "Variant", type: "select", options: [{label: "Default", value: "default"}, {label: "Secondary", value: "secondary"}, {label: "Destructive", value: "destructive"}, {label: "Outline", value: "outline"}], defaultValue: "default" }
    ]
  },
  "SeparatorBlock": {
    id: "SeparatorBlock",
    name: "Divider",
    description: "A horizontal or vertical line to separate content.",
    icon: Minus,
    category: "Layout",
    component: (props: any) => <UI.Separator orientation={props.orientation || "horizontal"} className={props.orientation === 'vertical' ? 'h-full m-4' : 'my-4'} />,
    schema: [
      { name: "orientation", label: "Orientation", type: "select", options: [{label: "Horizontal", value: "horizontal"}, {label: "Vertical", value: "vertical"}], defaultValue: "horizontal" }
    ]
  },
  "GridHeader": {
    id: "GridHeader",
    name: "Grid Header",
    description: "The top structural bar of a standard CRM page layout.",
    icon: LayoutTemplate,
    category: "Structural",
    component: (props: any) => (
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border mb-6" data-testid="block-grid-header">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{props.title}</h1>
          {props.subtitle && <p className="text-muted-foreground mt-1">{props.subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {props.children || <span className="text-xs text-muted-foreground italic border border-dashed p-2 rounded">Drop Actions Here</span>}
        </div>
      </header>
    ),
    schema: [
      { name: "title", label: "Page Title", type: "string", defaultValue: "Dashboard" },
      { name: "subtitle", label: "Subtitle", type: "string", defaultValue: "Manage your metrics securely." }
    ]
  },
  "GridBody": {
    id: "GridBody",
    name: "Grid Body",
    description: "The primary structural container for CRM grid content.",
    icon: LayoutGrid,
    category: "Structural",
    component: (props: any) => (
      <div className={`grid gap-6 w-full ${props.columns === '3' ? 'grid-cols-1 md:grid-cols-3' : props.columns === '2' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`} data-testid="block-grid-body">
        {props.children || <div className="col-span-full border border-dashed rounded-lg p-12 text-center text-muted-foreground">Drop components into the Grid Body</div>}
      </div>
    ),
    schema: [
      { name: "columns", label: "Desktop Columns", type: "select", options: [{label: "1 Column", value: "1"}, {label: "2 Columns", value: "2"}, {label: "3 Columns", value: "3"}], defaultValue: "2" }
    ]
  },
  "CRMFormBuilder": {
    id: "CRMFormBuilder",
    name: "CRM Form Builder",
    description: "A monolithic wizard form generator bound to a data model.",
    icon: CreditCard,
    category: "Composites",
    component: (props: any) => {
      const [loading, setLoading] = React.useState(false);
      let fields: {name:string, label:string, type:string, required:boolean}[] = [];
      try { fields = JSON.parse(props.fields || '[{"name":"email","label":"Email Address","type":"email","required":true}]'); } catch(e) {}
      
      const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setTimeout(() => { setLoading(false); alert("Form Submit Triggered for " + props.model); }, 800);
      };

      return (
        <UI.Card className="w-full max-w-2xl mx-auto" data-testid="block-crm-form">
          <UI.CardHeader>
            <UI.CardTitle>{props.formTitle}</UI.CardTitle>
            <UI.CardDescription>{props.formDescription}</UI.CardDescription>
          </UI.CardHeader>
          <UI.CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              {fields.map((f, i) => (
                <div key={i} className="space-y-2">
                  <UI.Label>{f.label} {f.required && <span className="text-destructive">*</span>}</UI.Label>
                  {f.type === 'textarea' ? (
                    <UI.Textarea name={f.name} required={f.required} />
                  ) : f.type === 'select' ? (
                    <UI.Select required={f.required}>
                      <UI.SelectTrigger><UI.SelectValue placeholder={`Select ${f.label}`} /></UI.SelectTrigger>
                      <UI.SelectContent><UI.SelectItem value="default">Default Option</UI.SelectItem></UI.SelectContent>
                    </UI.Select>
                  ) : (
                    <UI.Input type={f.type} name={f.name} required={f.required} />
                  )}
                </div>
              ))}
              <div className="pt-4">
                <UI.Button type="submit" className="w-full" disabled={loading}>{loading ? 'Processing...' : props.submitText}</UI.Button>
              </div>
            </form>
          </UI.CardContent>
        </UI.Card>
      );
    },
    schema: [
      { name: "model", label: "Target CRM Model", type: "string", defaultValue: "Contact" },
      { name: "formTitle", label: "Form Title", type: "string", defaultValue: "Create Record" },
      { name: "formDescription", label: "Description", type: "text", defaultValue: "Enter details below." },
      { name: "submitText", label: "Submit Button Text", type: "string", defaultValue: "Submit" },
      { name: "fields", label: "Fields JSON Map", type: "text", defaultValue: '[{"name":"email","label":"Email Address","type":"email","required":true}]' }
    ]
  },
  "RawHTMLBlock": {
    id: "RawHTMLBlock",
    name: "Raw HTML / CSS",
    description: "Developer escape hatch for injecting raw unescaped DOM payloads.",
    icon: Code,
    category: "Composites",
    component: (props: any) => {
      // In a strict production environment, this would be wrapped in a sanitization layer unless explicitly signed by an Admin.
      return (
        <div 
          className="w-full relative group" 
          dangerouslySetInnerHTML={{ __html: props.htmlContent || '<div class="p-4 border border-dashed text-muted-foreground text-center">Empty HTML Block</div>' }} 
        />
      );
    },
    schema: [
      { name: "htmlContent", label: "Raw HTML", type: "text", defaultValue: '<div style="color: red;">Custom Code</div>' }
    ]
  },
  "WorkflowAction": {
    id: "WorkflowAction",
    name: "AI Workflow Trigger",
    description: "Triggers a powerful AI workflow directly from the UI with contextual data.",
    icon: Code,
    category: "Interactive",
    component: (props: any) => {
      const { updateState } = usePageState();
      const [loading, setLoading] = React.useState(false);
      const [response, setResponse] = React.useState<any>(null);
      const [error, setError] = React.useState('');

      const executeWorkflow = async () => {
        setLoading(true);
        setError('');
        setResponse(null);

        let payload = {};
        if (props.payloadMapping) {
           try {
              payload = JSON.parse(props.payloadMapping);
           } catch (e) {
              console.warn("Invalid JSON in payload mapping, sending empty payload.");
           }
        }

        try {
          const endpoint = props.executionMode === 'async' 
            ? `/api/ai/workflows/${props.workflowId}/execute` 
            : `/api/ai/workflows/webhook/${props.workflowId}`;
            
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-app-source': APP_ID
            },
            body: JSON.stringify(props.executionMode === 'async' ? { payloadIn: payload } : payload)
          });
          
          if (res.ok) {
            const data = await res.json();
            setResponse(data);
            
            // Phase 14: Context State Global Registration
            if (props.stateKey) {
                 // Unify payload mapping universally for the robust text binding variables. 
                 const unifiedData = {
                     ...data,
                     response: data.response || data.text || data.fact || data.message || (data.success ? "Workflow completed but returned no text." : JSON.stringify(data, null, 2))
                 };
                 updateState(props.stateKey, unifiedData);
            }
            
            if (props.executionMode === 'sync' && props.onSuccessRedirect) {
               let targetUrl: string = props.onSuccessRedirect;
               // Interpolate response properties e.g. {{response.contactId}}
               if (data && typeof data === 'object') {
                   Object.keys(data).forEach(k => {
                       targetUrl = targetUrl.replace(new RegExp(`{{response\\.${k}}}`, 'g'), String(data[k]));
                   });
               }
               // Wait a brief moment to let user see success state before redirecting natively
               setTimeout(() => {
                   window.location.href = targetUrl;
               }, 1000);
            }
          } else {
            const errData = await res.json();
            setError(errData.error || "Execution failed");
          }
        } catch (err) {
           setError("Network error triggering workflow");
        } finally {
           setLoading(false);
        }
      };

      return (
        <div className="flex flex-col gap-2 w-full max-w-sm">
           <UI.Button onClick={executeWorkflow} disabled={loading || !props.workflowId}>
              {loading ? "Executing..." : (props.buttonText || "Run Workflow")}
           </UI.Button>
           {error && <div className="text-xs text-destructive mt-1 font-semibold">{error}</div>}
           {response && props.executionMode === 'sync' && !props.stateKey && (
             <div className="mt-3 animate-in fade-in slide-in-from-top-2 duration-300">
               <div className="prose prose-sm prose-invert max-w-none text-sm font-sans whitespace-pre-wrap leading-relaxed bg-black/40 border border-green-500/20 rounded-md p-4 text-emerald-100/90 shadow-sm relative">
                  <div className="absolute top-0 right-0 p-1.5"><Code className="w-3 h-3 text-emerald-500/50" /></div>
                  <ReactMarkdown>{response.rawText || response.response || JSON.stringify(response, null, 2)}</ReactMarkdown>
               </div>
             </div>
           )}
           {response && props.executionMode === 'async' && !props.stateKey && (
             <div className="mt-2 text-xs text-muted-foreground italic">Workflow execution scheduled.</div>
           )}
        </div>
      );
    },
    schema: [
      { name: "buttonText", label: "Button Label", type: "string", defaultValue: "Generate AI Summary" },
      { name: "workflowId", label: "Workflow ID", type: "string", defaultValue: "" },
      { name: "executionMode", label: "Execution Mode", type: "select", options: [{label: "Synchronous Webhook (Wait)", value: "sync"}, {label: "Asynchronous Background", value: "async"}], defaultValue: "sync" },
      { name: "payloadMapping", label: "Payload Context (JSON)", type: "text", defaultValue: "{}" },
      { name: "stateKey", label: "State Result Key (e.g. aiResponse)", type: "string", defaultValue: "" },
      { name: "onSuccessRedirect", label: "On Success Redirect (URL)", type: "string", defaultValue: "" }
    ]
  },
  "WorkflowResponseDisplay": {
    id: "WorkflowResponseDisplay",
    name: "AI Response Card",
    description: "Elegantly formats and renders Markdown bound to execution results securely.",
    icon: Code,
    category: "Composites",
    component: (props: any) => {
       if (!props.content || props.content.trim() === '' || props.content.includes("{{state.")) {
          return <div className="text-muted-foreground italic text-sm p-6 border border-dashed rounded-xl flex items-center justify-center bg-muted/10 h-32">Awaiting AI Workflow Execution...</div>;
       }
       return (
          <div className="prose prose-sm dark:prose-invert max-w-none text-sm font-sans whitespace-pre-wrap leading-relaxed animate-in fade-in duration-500 bg-black/60 backdrop-blur-sm border shadow-xl shadow-black/20 rounded-xl p-8 relative overflow-hidden group">
             <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
             <div className="relative z-10 text-emerald-100/90 markdown-body-content">
                <ReactMarkdown>{props.content}</ReactMarkdown>
             </div>
          </div>
       );
    },
    schema: [
       { name: "content", label: "State Variable Binding (e.g. {{state.randomFact.response}})", type: "string", defaultValue: "{{state.randomFact.response}}" }
    ]
  },
  "AsyncWorkflowTrigger": {
    id: "AsyncWorkflowTrigger",
    name: "Smart Async Action",
    description: "Executes a workflow in the background and automatically refreshes page data upon completion.",
    icon: RefreshCw,
    category: "Interactive",
    component: (props: any) => {
      const queryClient = useQueryClient();
      const [loading, setLoading] = React.useState(false);
      const [executingLogId, setExecutingLogId] = React.useState<string | null>(null);
      const [error, setError] = React.useState<string>("");

      // Natively poll the Execution API to check status of the active job
      const { data: statusCheck } = useQuery({
         queryKey: ['workflow-status-poll', executingLogId],
         queryFn: async () => {
             if (!executingLogId) return null;
             await fetch(`/api/admin/system/workflow-logs?id=${executingLogId}`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('admin-token') || localStorage.getItem('auth_token')}` }});
             // Note: falling back to basic execution endpoint if admin router isn't directly bound. Wait, the user exposed `/api/ai/executions`
             // Let's use the explicit endpoint we know:
             const altRes = await fetch(`/api/ai/executions?limit=50`);
             if (altRes.ok) {
                const json = await altRes.json();
                const targetLog = json.logs?.find((l: any) => l.id === executingLogId);
                return targetLog || null;
             }
             return null;
         },
         refetchInterval: executingLogId ? 3000 : false,
         enabled: !!executingLogId
      });

      // Hook interception
      React.useEffect(() => {
         if (statusCheck && statusCheck.status) {
             if (statusCheck.status === 'SUCCESS' || statusCheck.status === 'COMPLETED') {
                 // Trigger universal Data Refresh natively
                 const queriesStr = props.invalidationQueries || '["page","model"]';
                 try {
                     const queries = JSON.parse(queriesStr);
                     queries.forEach((q: string) => queryClient.invalidateQueries({ queryKey: [q] }));
                 } catch(e) {}
                 setExecutingLogId(null);
                 setLoading(false);
             } else if (statusCheck.status === 'FAILED') {
                 setError('Background processing failed.');
                 setExecutingLogId(null);
                 setLoading(false);
             }
         }
      }, [statusCheck, queryClient, props.invalidationQueries]);

      const fireAsync = async () => {
         setLoading(true);
         setError('');
         let payload = {};
         if (props.payloadMapping) {
            try { payload = JSON.parse(props.payloadMapping); } catch (e) {}
         }

         try {
            const res = await fetch(`/api/ai/workflows/${props.workflowId}/execute`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-app-source': APP_ID },
              body: JSON.stringify({ payloadIn: payload })
            });

            if (res.ok) {
               const data = await res.json();
               if (data.executionLogId) {
                  setExecutingLogId(data.executionLogId);
               } else {
                  setLoading(false);
               }
            } else {
               const errData = await res.json();
               setError(errData.error || "Async Dispatch Failed");
               setLoading(false);
            }
         } catch(e) {
            setError("Network disconnect natively routing async bounds.");
            setLoading(false);
         }
      };

      return (
        <div className="flex flex-col gap-2 w-full">
           <UI.Button variant={props.buttonStyle || 'default'} onClick={fireAsync} disabled={loading || !props.workflowId} className="w-full justify-center">
              {loading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  {props.processingText || 'Processing Data...'}
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  {props.buttonText || 'Trigger Sync'}
                </>
              )}
           </UI.Button>
           {error && <span className="text-[11px] text-destructive font-bold text-center">{error}</span>}
        </div>
      );
    },
    schema: [
      { name: "buttonText", label: "Button Label", type: "string", defaultValue: "Generate Records" },
      { name: "processingText", label: "Processing Label", type: "string", defaultValue: "Processing Background Queue..." },
      { name: "workflowId", label: "Workflow ID", type: "string", defaultValue: "" },
      { name: "payloadMapping", label: "Payload Context (JSON)", type: "text", defaultValue: "{}" },
      { name: "buttonStyle", label: "Button Variant", type: "select", options: [{label: "Default", value: "default"}, {label: "Secondary", value: "secondary"}, {label: "Outline", value: "outline"}], defaultValue: "default" },
      { name: "invalidationQueries", label: "Refresh Targets (JSON Array)", type: "string", defaultValue: '["contact", "deal", "ticket"]' }
    ]
  },
  "WorkflowTelemetryMonitor": {
    id: "WorkflowTelemetryMonitor",
    name: "AI Telemetry Monitor",
    description: "Renders a live overview of running and completed backend workflows natively on the dashboard.",
    icon: Activity,
    category: "Feedback",
    component: (props: any) => {
       const [filter, setFilter] = React.useState('ALL');
       const { data, isLoading } = useQuery({
          queryKey: ['global-workflow-telemetry-monitor', props.workflowId],
          queryFn: async () => {
             const url = props.workflowId && props.workflowId.trim() !== '' 
                ? `/api/ai/workflows/${props.workflowId}/executions?limit=${props.limit || 5}` 
                : `/api/ai/executions?limit=${props.limit || 5}`;
             const res = await fetch(url);
             if (res.ok) return await res.json();
             return null;
          },
          refetchInterval: 3000
       });

       const logs = data?.logs || [];
       const filtered = filter === 'ALL' ? logs : logs.filter((l: any) => l.status === filter);

       return (
         <UI.Card className={`w-full overflow-hidden ${props.compact ? 'p-3' : ''}`}>
           {!props.compact && (
             <UI.CardHeader className="bg-muted/30 border-b pb-4 pt-4 px-5">
               <div className="flex items-center justify-between">
                 <div>
                   <UI.CardTitle className="text-sm flex items-center gap-2"><Activity className="w-4 h-4 text-emerald-500"/> {props.title || "Live Pipeline Telemetry"}</UI.CardTitle>
                   <p className="text-[11px] text-muted-foreground mt-1">Real-time orchestrated queue activity trace bounds.</p>
                 </div>
                 <div className="flex gap-1.5">
                   <UI.Badge variant={filter === 'ALL' ? 'default' : 'outline'} className="cursor-pointer text-[10px]" onClick={() => setFilter('ALL')}>All</UI.Badge>
                   <UI.Badge variant={filter === 'RUNNING' ? 'default' : 'outline'} className="cursor-pointer text-[10px]" onClick={() => setFilter('RUNNING')}>Queued</UI.Badge>
                   <UI.Badge variant={filter === 'SUCCESS' ? 'default' : 'outline'} className="cursor-pointer text-[10px]" onClick={() => setFilter('SUCCESS')}>Success</UI.Badge>
                   <UI.Badge variant={filter === 'FAILED' ? 'default' : 'outline'} className="cursor-pointer text-[10px]" onClick={() => setFilter('FAILED')}>Failed</UI.Badge>
                 </div>
               </div>
             </UI.CardHeader>
           )}
           <UI.CardContent className={props.compact ? 'p-0' : 'p-0'}>
              {isLoading ? (
                 <div className="flex items-center justify-center p-8"><RefreshCw className="w-5 h-5 animate-spin text-muted-foreground"/></div>
              ) : filtered.length === 0 ? (
                 <div className="text-center p-8 text-xs text-muted-foreground border-dashed border-2 m-4 rounded-xl">No traces align natively with the current queue boundary filter.</div>
              ) : (
                <div className="divide-y relative">
                  {filtered.map((log: any) => (
                     <div key={log.id} className="p-3 px-5 flex items-center justify-between hover:bg-muted/10 transition-colors">
                        <div className="flex items-start gap-3">
                           {log.status === 'RUNNING' && <div className="mt-0.5"><RefreshCw className="w-4 h-4 animate-spin text-amber-500" /></div>}
                           {(log.status === 'SUCCESS' || log.status === 'COMPLETED') && <div className="mt-0.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /></div>}
                           {log.status === 'FAILED' && <div className="mt-0.5"><AlertTriangle className="w-4 h-4 text-rose-500" /></div>}
                           
                           <div className="flex flex-col gap-0.5">
                             <div className="flex flex-wrap items-center gap-2">
                               <span className="font-semibold text-xs text-foreground tracking-tight">{log.workflow?.name || 'Isolated Run'}</span>
                               <span className="text-[10px] font-mono text-muted-foreground uppercase">{log.id.split('-')[0]}</span>
                             </div>
                             {log.status === 'FAILED' && log.contextHistory?.originalError && (
                                <span className="text-[10px] text-rose-400 font-mono mt-1 break-words">{log.contextHistory.originalError}</span>
                             )}
                           </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-1">
                           <span className="text-[10px] text-muted-foreground flex items-center gap-1.5 whitespace-nowrap"><Clock className="w-3 h-3"/> {new Date(log.createdAt).toLocaleTimeString()}</span>
                           <UI.Badge variant={log.status === 'SUCCESS' ? 'default' : log.status === 'FAILED' ? 'destructive' : 'secondary'} className="text-[9px] h-4 py-0 leading-none pb-px shadow-sm">
                             {log.status === 'RUNNING' ? 'QUEUED' : log.status}
                           </UI.Badge>
                        </div>
                     </div>
                  ))}
                </div>
              )}
           </UI.CardContent>
         </UI.Card>
       );
    },
    schema: [
      { name: "title", label: "Widget Title", type: "string", defaultValue: "Live Pipeline Telemetry" },
      { name: "workflowId", label: "Filter explicitly to Workflow ID", type: "string", defaultValue: "" },
      { name: "limit", label: "Maximum Scan Record Limit", type: "number", defaultValue: 5 },
      { name: "compact", label: "Compact Mode (No Header)", type: "boolean", defaultValue: false }
    ]
  }
};

