import { notFound } from "next/navigation";
import AlertTable from "@/components/AlertTable";
import AutoRefresh from "@/components/AutoRefresh";
import Badge from "@/components/Badge";
import { LineChart } from "@/components/Charts";
import Filters from "@/components/Filters";
import ResourceForm, { Field } from "@/components/ResourceForm";
import RowActions from "@/components/RowActions";
import { APIError } from "@/lib/api";
import { canOperate, get, requireUser } from "@/lib/auth";
import { options } from "@/lib/forms";
import type { Alert, AlertRule, History, Server } from "@/lib/types";

export default async function ServerDetail({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string; minutes?: string }>;
}) {
  const operate = canOperate(await requireUser());
  const id = Number((await params).id);
  const { edit: editId, minutes = "15" } = await searchParams;
  let server: Server;
  try {
    server = await get<Server>(`/servers/${id}`);
  } catch (e) {
    if (e instanceof APIError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
  const [history, rules, alerts] = await Promise.all([
    get<History>(`/monitoring/servers/${id}?minutes=${Number(minutes) || 15}`),
    get<AlertRule[]>(`/alert-rules?serverId=${id}`),
    get<Alert[]>(`/alerts?serverId=${id}`),
  ]);
  const last = history.points.at(-1);
  const edit = rules.find((r) => r.id === Number(editId));
  const fields: Field[] = [
    { name: "metricType", label: "Mesure", type: "select", options: options(["CPU", "RAM"]), value: edit?.metricType },
    { name: "threshold", label: "Seuil (%)", type: "number", step: "0.1", value: edit?.threshold },
    { name: "severity", label: "Gravité", type: "select", options: options(["INFO", "WARNING", "CRITICAL"]), value: edit?.severity },
    { name: "serverId", label: "Serveur", type: "select", options: [{ value: id, label: server.name }], value: id },
  ];
  return (
    <>
      <h1 className="h3">{server.name} <Badge value={server.status} /></h1>
      <p>{server.provider} {server.region}, {server.ip}, {server.cpu} vCPU, {server.ram} Go RAM, {server.storage} Go. Projet {server.project?.name}.</p>
      <AutoRefresh />
      <p>
        CPU <strong>{last ? `${last.cpuUsage} %` : "n/a"}</strong>, RAM <strong>{last ? `${last.ramUsage} %` : "n/a"}</strong>,
        disponibilité <strong>{history.availability === null ? "n/a" : `${history.availability} %`}</strong>
      </p>
      <Filters path={`/servers/${id}`} fields={[{ name: "minutes", label: "Période", value: minutes, options: [{ value: 5, label: "5 min" }, { value: 15, label: "15 min" }, { value: 60, label: "1 h" }, { value: 1440, label: "24 h" }] }]} />
      <section className="card card-body mb-4"><LineChart points={history.points} /></section>
      <h2 className="h5">Applications</h2>
      <ul className="list-group mb-4">
        {server.applications?.map((a) => (
          <li key={a.id} className="list-group-item d-flex justify-content-between">
            <span>{a.name} {a.version} ({a.environment?.name})</span><Badge value={a.status} />
          </li>
        ))}
        {!server.applications?.length && <li className="list-group-item">Aucune application.</li>}
      </ul>
      <h2 className="h5">Seuils d’alerte</h2>
      {operate && <ResourceForm key={edit?.id ?? "new"} resource="alert-rules" id={edit?.id} fields={fields} back={`/servers/${id}`} title={edit ? "Modifier le seuil" : "Ajouter un seuil"} />}
      <table className="table align-middle">
        <thead><tr><th>Condition</th><th>Gravité</th><th></th></tr></thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.id}>
              <td>{r.metricType} &gt; {r.threshold} %</td><td><Badge value={r.severity} /></td>
              <td>{operate && <RowActions resource="alert-rules" id={r.id} name={`${r.metricType} > ${r.threshold}`} editHref={`/servers/${id}?edit=${r.id}`} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2 className="h5">Historique des incidents</h2>
      <AlertTable alerts={alerts} operate={operate} />
    </>
  );
}
