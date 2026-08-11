import React from 'react';
import { getPlanLabel } from '../hooks/use-plan';

export interface UpgradePromptProps {
  /** The minimum plan name or tier required */
  requiredPlan: string | number;
  /** Optional feature description */
  featureName?: string;
  /** Optional CTA action */
  onUpgrade?: () => void;
}

/**
 * A styled upgrade prompt banner that shows when a feature requires a higher plan.
 */
export const UpgradePrompt: React.FC<UpgradePromptProps> = ({
  requiredPlan,
  featureName,
  onUpgrade
}) => {
  const planLabel = typeof requiredPlan === 'number' 
    ? getPlanLabel(requiredPlan) 
    : requiredPlan;

  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/20 flex items-center justify-center mb-4">
        <svg className="w-8 h-8 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold mb-2">
        {featureName ? `${featureName} requires` : 'This feature requires'} {planLabel}
      </h3>
      <p className="text-sm text-muted-foreground mb-4">
        Upgrade your plan to unlock this feature and get access to advanced capabilities.
      </p>
      {onUpgrade && (
        <button
          onClick={onUpgrade}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 transition-all shadow-sm hover:shadow-md"
        >
          Upgrade to {planLabel}
        </button>
      )}
    </div>
  );
};
