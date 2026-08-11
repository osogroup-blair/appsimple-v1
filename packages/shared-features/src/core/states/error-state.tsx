// @ts-nocheck
import { AlertCircle } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  description?: string;
}

export function ErrorState({ 
  title = "Something went wrong", 
  description = "An error occurred while loading this data. Please try again later." 
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive">
      <AlertCircle className="h-8 w-8 mb-4 opacity-80" />
      <h3 className="font-semibold text-lg">{title}</h3>
      <p className="text-sm mt-1 opacity-90 max-w-sm">{description}</p>
    </div>
  );
}
