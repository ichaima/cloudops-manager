import Badge from "@/components/Badge";
import Filters from "@/components/Filters";
import ResourceForm, { Field } from "@/components/ResourceForm";
import RowActions from "@/components/RowActions";
import { canOperate, get, requireUser } from "@/lib/auth";
import { byName, options, query } from "@/lib/forms";
import type { Application, Environment, Server } from "@/lib/types";

export default async function Applications({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const operate = canOperate(await requireUser());
  const params = await searchParams;
  const [apps, servers, envs] = await Promise.all([
    get<Application[]>(`/applications${query(params, ["serverId", "status", "envType"])}`),
    get<Server[]>("/servers"),
    get<Environment[]>("/environments"),
  ]);
  const edit = apps.find((a) => a.id === Number(params.edit));
  const statuses = options(["RUNNING", "STOPPED", "ERROR"]);
  const fields: Field[] = [
    { name: "name", label: "Nom", value: edit?.name },
    { name: "version", label: "Version", value: edit?.version },
    { name: "status", label: "Statut", type: "select", options: statuses, value: edit?.status ?? "RUNNING" },
    { name: "serverId", label: "Serveur", type: "select", options: servers.map((s) => ({ value: s.id, label: `${s.name} (${s.project?.name})` })), value: edit?.serverId },
    { name: "environmentId", label: "Environnement (du même projet)", type: "select", options: envs.map((e) => ({ value: e.id, label: `${e.project?.name} : ${e.name}` })), value: edit?.environmentId },
  ];
  return (
    <>
      <h1 className="h3">Applications</h1>
      {operate && <ResourceForm key={edit?.id ?? "new"} resource="applications" id={edit?.id} fields={fields} back="/applications" title={edit ? `Modifier ${edit.name}` : "Ajouter une application"} />}
      <Filters path="/applications" fields={[
        { name: "serverId", label: "Serveur", options: byName(servers), value: params.serverId },
        { name: "envType", label: "Environnement", options: options(["DEV", "STAGING", "PROD"]), value: params.envType },
        { name: "status", label: "Statut", options: statuses, value: params.status },
      ]} />
      <div className="table-responsive">
        <table className="table align-middle">
          <thead><tr><th>Application</th><th>Version</th><th>Serveur</th><th>Environnement</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            {apps.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td><td>{a.version}</td><td>{a.server?.name}</td>
                <td>{a.environment?.project?.name} : {a.environment?.name}</td>
                <td><Badge value={a.status} /></td>
                <td>{operate && <RowActions resource="applications" id={a.id} name={a.name} editHref={`/applications?edit=${a.id}`} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!apps.length && <p className="text-secondary">Aucune application trouvée.</p>}
    </>
  );
}
