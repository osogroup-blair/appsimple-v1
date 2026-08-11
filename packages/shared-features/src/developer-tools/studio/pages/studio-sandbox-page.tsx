import { StudioCollectionsSidebar } from "../components/collections-sidebar";
import { RequestBuilder } from "../components/request-builder";
import { ResponseInspector } from "../components/response-inspector";

import { useState } from 'react';
import { SnippetViewer } from '../components/snippet-viewer';
import { VisualSchemaDesigner } from '../components/visual-schema-designer';
import { DependencyGraph } from '../components/dependency-graph';

export function StudioSandboxPage() {
  const [activeTab, setActiveTab] = useState<'execute' | 'design' | 'schema' | 'graph'>('execute');

  // Hardcoded for UI validation
  const testSchemaId = '1d818fa4-cb61-46c9-9176-76091268c1b3'; // the ID we seeded earlier

  return (
    <div className="flex h-full bg-background/50 overflow-hidden flex-col">
      <div className="flex items-center space-x-4 border-b px-4 py-2 bg-muted/20">
        <button 
          onClick={() => setActiveTab('execute')}
          className={`px-3 py-1 text-sm font-medium rounded-md ${activeTab === 'execute' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
        >
          API Client (Execute)
        </button>
        <button 
          onClick={() => setActiveTab('design')}
          className={`px-3 py-1 text-sm font-medium rounded-md ${activeTab === 'design' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
        >
          Mock Engine Designer
        </button>
        <button 
          onClick={() => setActiveTab('schema')}
          className={`px-3 py-1 text-sm font-medium rounded-md border border-emerald-500/30 ${activeTab === 'schema' ? 'bg-emerald-500/20 text-emerald-400' : 'text-emerald-500/70 hover:bg-emerald-500/10'}`}
        >
          Visual Schema Developer
        </button>
        <button 
          onClick={() => setActiveTab('graph')}
          className={`px-3 py-1 text-sm font-medium rounded-md border border-purple-500/30 ${activeTab === 'graph' ? 'bg-purple-500/20 text-purple-400' : 'text-purple-500/70 hover:bg-purple-500/10'}`}
        >
          Governance Graph
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {activeTab === 'graph' ? (
           <div className="flex-1 w-full bg-background overflow-hidden relative">
              <DependencyGraph />
           </div>
        ) : activeTab === 'schema' ? (
          <div className="flex-1 w-full bg-background overflow-y-auto">
             <VisualSchemaDesigner />
          </div>
        ) : (
          <>
            {/* LEFT SIDEBAR: Collections & Environments */}
            <StudioCollectionsSidebar />

            {/* CENTER CANVAS: Request Builder OR Snippet Generator */}
            <div className="flex-1 border-r bg-background flex flex-col min-w-[30%]">
              {activeTab === 'execute' ? (
                <RequestBuilder />
              ) : (
                <div className="flex-1 p-6 flex flex-col gap-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold tracking-tight">Mock Route Simulator</h2>
                    <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold">Active</div>
                  </div>
                  <p className="text-muted-foreground text-sm">
                    Design schema payloads natively and distribute integration snippets to frontend developers.
                  </p>
                  
                  <div className="border rounded-md p-4 space-y-4">
                    <h3 className="font-semibold text-sm">Target Route: <code>/hello</code></h3>
                    <SnippetViewer schemaId={testSchemaId} path="/hello" />
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT SIDEBAR: Response Inspector */}
            <div className="flex-1 max-w-[50%] bg-card flex flex-col shrink-0 border-l">
              <ResponseInspector />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
