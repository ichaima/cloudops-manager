const COLORS: Record<string, string> = {
  RUNNING: "success", RESOLVED: "success",
  OFFLINE: "danger", ERROR: "danger", CRITICAL: "danger", OPEN: "danger",
  MAINTENANCE: "warning", WARNING: "warning", ACKNOWLEDGED: "warning",
  STOPPED: "secondary", INFO: "info",
};

export default function Badge({ value }: { value: string }) {
  return <span className={`badge text-bg-${COLORS[value] ?? "secondary"}`}>{value}</span>;
}
