export function DataTableColumnHeader({ title, className }: any) {
  return <div className={className || "font-medium"}>{title}</div>;
}
