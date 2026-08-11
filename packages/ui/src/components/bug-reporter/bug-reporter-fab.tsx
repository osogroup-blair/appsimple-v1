import { useState } from 'react';
import { BugIcon } from 'lucide-react';
import { useBugReporter } from './bug-reporter-provider';
import { cn } from '../../utils';

export const BugReporterFab = () => {
  const { openModal, isModalOpen } = useBugReporter();
  const [hovered, setHovered] = useState(false);

  if (isModalOpen) return null;

  return (
    <button
      id="bug-reporter-fab"
      onClick={openModal}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "fixed bottom-6 right-6 z-50 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-lg hover:shadow-xl transition-all duration-300 group",
        hovered ? "w-40 h-14" : "w-14 h-14"
      )}
      aria-label="Report Bug"
    >
      <BugIcon className={cn("w-6 h-6 transition-all", hovered ? "mr-2 ml-4" : "")} />
      <span className={cn(
        "overflow-hidden whitespace-nowrap text-sm font-semibold transition-all duration-300",
        hovered ? "w-24 opacity-100" : "w-0 opacity-0"
      )}>
        Report Bug
      </span>
      {/* Subtle pulse ring */}
      <span className="absolute -inset-1 rounded-full border-2 border-destructive opacity-30 animate-ping group-hover:hidden" />
    </button>
  );
};
