import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../core/providers/auth-provider';
import { Card, CardContent, CardHeader, CardTitle, Button } from '@appsimple/ui';
import {
  CheckCircle2, XCircle, Clock, Loader2, ChevronDown, ChevronUp,
  Database, LayoutTemplate, GitBranch, Zap, Brain, AlertCircle
} from 'lucide-react';
import type { PhasePushRunDetail, PhasePushUnitDetail, PhasePushLlmCall } from '../api/blueprint-api';
import * as BlueprintApi from '../api/blueprint-api';

// ─── Types ────────────────────────────────────────────────────

interface PushRunViewerProps {
  blueprintId: string;
  runId: string;
  /** If provided, loads from this data directly instead of fetching */
  initialData?: PhasePushRunDetail;
  onClose?: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────

function unitTypeIcon(type: string) {
  if (type === 'business_object') return <Database className="w-4 h-4 text-emerald-500" />;
  if (type === 'page') return <LayoutTemplate className="w-4 h-4 text-indigo-500" />;
  if (type === 'flow_item') return <GitBranch className="w-4 h-4 text-amber-500" />;
  return <Zap className="w-4 h-4 text-slate-400" />;
}

function purposeLabel(purpose: string) {
  const map: Record<string, string> = {
    seed_data: 'Seed Data',
    page_build: 'Page Builder',
    workflow_dag: 'Workflow DAG',
    state_machine: 'State Machine',
  };
  return map[purpose] || purpose;
}

function statusBadge(status: string) {
  const cfg: Record<string, { label: string; className: string }> = {
    COMPLETE: { label: 'Complete', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    FAILED:   { label: 'Failed',   className: 'bg-red-100 text-red-700 border-red-200' },
    SKIPPED:  { label: 'Skipped',  className: 'bg-slate-100 text-slate-500 border-slate-200' },
    RUNNING:  { label: 'Running',  className: 'bg-blue-100 text-blue-600 border-blue-200' },
    PENDING:  { label: 'Pending',  className: 'bg-slate-100 text-slate-400 border-slate-200' },
    PARTIAL_FAILURE: { label: 'Partial', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  };
  const c = cfg[status] || { label: status, className: 'bg-slate-100 text-slate-500 border-slate-200' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${c.className}`}>
      {c.label}
    </span>
  );
}

function formatMs(ms: number | null) {
  if (ms === null) return '—';
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

function formatTime(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// ─── LLM Call Row ─────────────────────────────────────────────

function LlmCallRow({ call }: { call: PhasePushLlmCall }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-slate-700 rounded-md overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between px-3 py-2 bg-slate-800 hover:bg-slate-750 text-left"
      >
        <div className="flex items-center gap-3">
          <Brain className={`w-3.5 h-3.5 ${call.success ? 'text-emerald-400' : 'text-red-400'}`} />
          <span className="text-xs font-mono text-slate-300">
            [{call.callIndex}] {purposeLabel(call.purpose)}
          </span>
          <span className="text-xs text-slate-500">{call.model}</span>
          <span className="text-xs text-slate-500">{formatMs(call.durationMs)}</span>
        </div>
        <div className="flex items-center gap-2">
          {call.success
            ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            : <XCircle className="w-3.5 h-3.5 text-red-400" />
          }
          {expanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
        </div>
      </button>

      {expanded && (
        <div className="bg-slate-900 divide-y divide-slate-800">
          {/* System Prompt */}
          <div className="p-3">
            <div className="text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wide">System Prompt</div>
            <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed max-h-48 overflow-y-auto">
              {call.systemPrompt}
            </pre>
          </div>

          {/* User Prompt */}
          <div className="p-3">
            <div className="text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wide">User Prompt</div>
            <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed max-h-32 overflow-y-auto">
              {call.userPrompt}
            </pre>
          </div>

          {/* Raw Response */}
          <div className="p-3">
            <div className="text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wide">
              Raw LLM Response {!call.success && <span className="text-red-400">(Parse Failed)</span>}
            </div>
            <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed max-h-48 overflow-y-auto">
              {call.rawResponse || '— no response captured —'}
            </pre>
          </div>

          {/* Parsed Output */}
          {call.parsedOutput && (
            <div className="p-3">
              <div className="text-xs font-semibold text-slate-400 mb-1 uppercase tracking-wide">Parsed Output</div>
              <pre className="text-xs text-emerald-300 whitespace-pre-wrap font-mono leading-relaxed max-h-48 overflow-y-auto">
                {JSON.stringify(call.parsedOutput, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Unit Row ─────────────────────────────────────────────────

function UnitRow({ unit }: { unit: PhasePushUnitDetail }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-white hover:bg-slate-50 text-left"
      >
        {/* Status icon */}
        <div className="flex-shrink-0">
          {unit.status === 'COMPLETE' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
          {unit.status === 'FAILED'   && <XCircle className="w-4 h-4 text-red-500" />}
          {unit.status === 'SKIPPED'  && <Clock className="w-4 h-4 text-slate-400" />}
          {unit.status === 'RUNNING'  && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
          {unit.status === 'PENDING'  && <Clock className="w-4 h-4 text-slate-300" />}
        </div>

        {/* Type icon + name */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {unitTypeIcon(unit.unitType)}
          <span className="text-sm font-medium text-slate-800 truncate">{unit.artifactName}</span>
          <span className="text-xs text-slate-400 flex-shrink-0">[{unit.unitType.replace('_', ' ')}]</span>
        </div>

        {/* Status badge + runtime ID */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {unit.runtimeId && (
            <span className="text-xs font-mono text-slate-400 hidden sm:block truncate max-w-[120px]">
              → {unit.runtimeId.substring(0, 8)}…
            </span>
          )}
          {statusBadge(unit.status)}
          <span className="text-xs text-slate-400">{unit.llmCalls.length} call{unit.llmCalls.length !== 1 ? 's' : ''}</span>
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-950 p-3 space-y-2">
          {/* Unit metadata */}
          <div className="flex flex-wrap gap-4 text-xs text-slate-400 px-1 pb-2 border-b border-slate-800">
            <span><span className="text-slate-500">Artifact ID:</span> <span className="font-mono">{unit.artifactId}</span></span>
            {unit.runtimeId && <span><span className="text-slate-500">Runtime ID:</span> <span className="font-mono">{unit.runtimeId}</span></span>}
            {unit.startedAt && <span><span className="text-slate-500">Started:</span> {formatTime(unit.startedAt)}</span>}
            {unit.completedAt && <span><span className="text-slate-500">Completed:</span> {formatTime(unit.completedAt)}</span>}
          </div>

          {/* Error */}
          {unit.errorMessage && (
            <div className="flex items-start gap-2 p-2 bg-red-950 rounded border border-red-800">
              <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
              <span className="text-xs text-red-300 font-mono">{unit.errorMessage}</span>
            </div>
          )}

          {/* LLM calls */}
          {unit.llmCalls.length > 0 ? (
            <div className="space-y-2">
              {unit.llmCalls.map(call => (
                <LlmCallRow key={call.id} call={call} />
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 text-center py-3">No LLM calls recorded for this unit</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────

export function PushRunViewer({ blueprintId, runId, initialData, onClose }: PushRunViewerProps) {
  const { token } = useAuth();
  const [run, setRun] = useState<PhasePushRunDetail | null>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);

  const loadRun = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await BlueprintApi.getPushRun(token, blueprintId, runId);
      setRun(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, blueprintId, runId]);

  // Auto-load if no initial data
  useEffect(() => {
    if (!initialData) loadRun();
  }, [initialData, loadRun]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        <span className="text-sm">Loading push run...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 p-6 text-red-500">
        <AlertCircle className="w-5 h-5" />
        <span className="text-sm">{error}</span>
        <Button variant="outline" size="sm" onClick={loadRun}>Retry</Button>
      </div>
    );
  }

  if (!run) return null;

  const summary = run.summary;

  return (
    <Card className="border shadow-sm">
      <CardHeader className="pb-3 border-b bg-slate-50/50">
        <CardTitle className="text-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-indigo-500" />
            <span>Push Run</span>
            <span className="font-mono text-xs text-slate-500">{run.id.substring(0, 8)}…</span>
            {statusBadge(run.status)}
          </div>
          <div className="flex items-center gap-3">
            {summary && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="text-emerald-600 font-semibold">{summary.unitsComplete}</span> complete
                {summary.unitsFailed > 0 && <>
                  <span className="text-red-500 font-semibold">{summary.unitsFailed}</span> failed
                </>}
                <span>/ {summary.unitsTotal} total</span>
              </div>
            )}
            <span className="text-xs text-slate-400">
              {formatTime(run.startedAt)}
              {run.completedAt && ` → ${formatTime(run.completedAt)}`}
            </span>
            <Button variant="outline" size="sm" onClick={loadRun} className="text-xs h-7">Refresh</Button>
            {onClose && (
              <Button variant="ghost" size="sm" onClick={onClose} className="h-7 text-xs">Close</Button>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-2">
        {run.units.length === 0 ? (
          <div className="text-sm text-slate-400 text-center py-8">No units recorded for this run.</div>
        ) : (
          run.units.map(unit => (
            <UnitRow key={unit.id} unit={unit} />
          ))
        )}
      </CardContent>
    </Card>
  );
}
