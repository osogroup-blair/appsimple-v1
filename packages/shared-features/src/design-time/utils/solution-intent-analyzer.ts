import type { DesignTimeProject } from '../types/design-time-project';
import { analyzeStrategyCompleteness } from './strategy-analyzer';
import { analyzeArchitectureCompleteness } from './architecture-analyzer';

export interface ReadinessReport {
  isReady: boolean;
  blockers: string[];
}

export function analyzeSolutionIntentReadiness(project: DesignTimeProject | null): ReadinessReport {
  if (!project) return { isReady: false, blockers: ['Project not loaded.'] };

  const strategyReport = analyzeStrategyCompleteness(project);
  const archReport = analyzeArchitectureCompleteness(project);

  const blockers: string[] = [];

  if (strategyReport.score < 100) {
    blockers.push(`Strategy layer is incomplete (${strategyReport.score}%). Requires 100%.`);
  }

  if (archReport.score < 80) {
    blockers.push(`Architecture layer is incomplete (${archReport.score}%). Requires at least 80%.`);
  }

  // Removed empty phases blocker so users can reach the Phase Index grid to create their first phase

  return {
    isReady: blockers.length === 0,
    blockers
  };
}

export function countUnitsForPlan(project: DesignTimeProject | null, phaseId: string): number {
  if (!project) return 0;
  
  const mapEntries = project.solution_intent?.phase_capability_map || [];
  const phaseEntries = mapEntries.filter(m => m.phase_ref === phaseId);
  
  let count = 0;
  for (const entry of phaseEntries) {
    count += (entry.included_detail_refs || []).length;
  }
  
  return count;
}
