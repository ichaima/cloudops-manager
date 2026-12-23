export type Role = "ADMIN" | "DEVOPS" | "VIEWER";
export type User = { id: number; email: string; fullName: string; role: Role; teams?: Team[] };
export type Team = { id: number; name: string; members?: User[]; projects?: Project[] };
export type Environment = { id: number; name: string; type: string; projectId: number; project?: Project };
export type Project = {
  id: number; name: string; description: string; createdAt: string; teamId: number;
  team?: Team; environments?: Environment[]; servers?: Server[];
};
export type Server = {
  id: number; name: string; provider: string; region: string; cpu: number; ram: number; storage: number;
  ip: string; status: string; projectId: number; project?: Project; applications?: Application[];
};
export type Application = {
  id: number; name: string; version: string; status: string; serverId: number; environmentId: number;
  server?: Server; environment?: Environment;
};
export type Point = { timestamp: string; cpuUsage: number; ramUsage: number; isUp?: boolean };
export type History = { points: Point[]; availability: number | null };
export type AlertRule = { id: number; metricType: string; threshold: number; severity: string; serverId: number };
export type Alert = {
  id: number; message: string; severity: string; status: string; createdAt: string; resolvedAt: string | null;
  rule?: { serverId: number; server?: Server };
};
export type Dashboard = {
  counters: Record<"projects" | "servers" | "serversRunning" | "applications" | "applicationsInError" | "activeAlerts", number>;
  availability: number | null;
  history: Point[];
  serversByProvider: Record<string, number>;
  alertsBySeverity: Record<string, number>;
  recentAlerts: Alert[];
};
