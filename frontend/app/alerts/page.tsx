import AlertTable from "@/components/AlertTable";
import AutoRefresh from "@/components/AutoRefresh";
import Filters from "@/components/Filters";
import { canOperate, get, requireUser } from "@/lib/auth";
import { byName, options, query } from "@/lib/forms";
import type { Alert, Server } from "@/lib/types";

export default async function Alerts({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const operate = canOperate(await requireUser());
  const params = await searchParams;
  const [alerts, servers] = await Promise.all([
    get<Alert[]>(`/alerts${query(params, ["status", "severity", "serverId"])}`),
    get<Server[]>("/servers"),
  ]);
  return (
    <>
      <h1 className="h3">Alertes et historique</h1>
      <AutoRefresh />
      <Filters path="/alerts" fields={[
        { name: "status", label: "État", options: options(["OPEN", "ACKNOWLEDGED", "RESOLVED"]), value: params.status },
        { name: "severity", label: "Gravité", options: options(["INFO", "WARNING", "CRITICAL"]), value: params.severity },
        { name: "serverId", label: "Serveur", options: byName(servers), value: params.serverId },
      ]} />
      <AlertTable alerts={alerts} operate={operate} />
      <p className="small text-secondary">Les seuils se règlent sur la page de chaque serveur.</p>
    </>
  );
}
