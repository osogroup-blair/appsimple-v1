import { Bug } from 'lucide-react'; // note: lucide-react uses Bug, not BugIcon directly unless imported as BugIcon
import { useBugReporter } from './bug-reporter-provider';

export const BugReporterTrigger = () => {
  const { openModal, isModalOpen } = useBugReporter();

  return (
    <button
      onClick={openModal}
      disabled={isModalOpen}
      className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 w-9"
      title="Report a Bug"
      aria-label="Report a Bug"
    >
      <Bug className="w-4 h-4 text-destructive" />
    </button>
  );
};
