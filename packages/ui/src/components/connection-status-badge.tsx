import { cn } from "../utils";
export type ConnectionStatus = "connected" | "disconnected" | "reconnecting";
interface ConnectionStatusBadgeProps {
  status: ConnectionStatus;
  className?: string;
}
export function ConnectionStatusBadge({
  status,
  className,
}: ConnectionStatusBadgeProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 text-xs font-medium px-2 py-1 border transition-all duration-300",
        status === "connected" &&
          "border-success/30 bg-success/10 text-success dark:text-success",
        status === "disconnected" &&
          "border-destructive/30 bg-destructive/10 text-destructive",
        status === "reconnecting" &&
          "border-warning/30 bg-warning/10 text-warning dark:text-warning",
        className,
      )}
    >
      {" "}
      <span
        className={cn(
          "h-1.5 w-1.5 ",
          status === "connected" && "bg-success",
          status === "disconnected" && "bg-destructive",
          status === "reconnecting" && "bg-warning animate-pulse",
        )}
      />{" "}
      {status === "connected" && "Live"}{" "}
      {status === "disconnected" && "Offline"}{" "}
      {status === "reconnecting" && "Reconnecting…"}{" "}
    </div>
  );
}
