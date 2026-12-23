import Link from "next/link";
import Badge from "@/components/Badge";
import Filters from "@/components/Filters";
import ResourceForm from "@/components/ResourceForm";
import RowActions from "@/components/RowActions";
import { canOperate, get, requireUser } from "@/lib/auth";
import { byName, options, query, serverFields } from "@/lib/forms";
import type { Project, Server } from "@/lib/types";

export default async function Servers({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const operate = canOperate(await requireUser());
  const params = await searchParams;
  const [servers, projects] = await Promise.all([
    get<Server[]>(`/servers${query(params, ["search", "provider", "status", "projectId"])}`),
    get<Project[]>("/projects"),
  ]);
  const edit = servers.find((s) => s.id === Number(params.edit));
  return (
    <>
      <h1 className="h3">Serveurs</h1>
      {operate && <ResourceForm key={edit?.id ?? "new"} resource="servers" id={edit?.id} fields={serverFields(projects, edit)} back="/servers" title={edit ? `Modifier ${edit.name}` : "Ajouter un serveur"} />}
      <Filters path="/servers" fields={[
        { name: "search", label: "Nom", value: params.search },
        { name: "provider", label: "Fournisseur", options: options(["OVH", "AWS", "Azure", "GCP", "Hetzner", "DigitalOcean"]), value: params.provider },
        { name: "status", label: "Statut", options: options(["RUNNING", "OFFLINE", "MAINTENANCE"]), value: params.status },
        { name: "projectId", label: "Projet", options: byName(projects), value: params.projectId },
      ]} />
      <div className="table-responsive">
        <table className="table align-middle">
          <thead><tr><th>Serveur</th><th>Projet</th><th>Fournisseur</th><th>Ressources</th><th>IP</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            {servers.map((s) => (
              <tr key={s.id}>
                <td><Link href={`/servers/${s.id}`}>{s.name}</Link></td>
                <td>{s.project?.name}</td>
                <td>{s.provider} ({s.region})</td>
                <td>{s.cpu} vCPU, {s.ram} Go RAM, {s.storage} Go</td>
                <td>{s.ip}</td>
                <td><Badge value={s.status} /></td>
                <td>{operate && <RowActions resource="servers" id={s.id} name={s.name} editHref={`/servers?edit=${s.id}`} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!servers.length && <p className="text-secondary">Aucun serveur trouvé.</p>}
    </>
  );
}
