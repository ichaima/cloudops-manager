import Link from "next/link";
import Filters from "@/components/Filters";
import ResourceForm, { Field } from "@/components/ResourceForm";
import RowActions from "@/components/RowActions";
import { get, isAdmin, requireUser } from "@/lib/auth";
import { byName, query } from "@/lib/forms";
import type { Project, Team } from "@/lib/types";

export default async function Projects({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = isAdmin(await requireUser());
  const params = await searchParams;
  const [projects, teams] = await Promise.all([
    get<Project[]>(`/projects${query(params, ["search", "teamId"])}`),
    get<Team[]>("/teams"),
  ]);
  const edit = projects.find((p) => p.id === Number(params.edit));
  const fields: Field[] = [
    { name: "name", label: "Nom", value: edit?.name },
    { name: "description", label: "Description", value: edit?.description, required: false },
    { name: "teamId", label: "Équipe", type: "select", options: byName(teams), value: edit?.teamId },
  ];
  return (
    <>
      <h1 className="h3">Projets</h1>
      {admin && <ResourceForm key={edit?.id ?? "new"} resource="projects" id={edit?.id} fields={fields} back="/projects" title={edit ? `Modifier ${edit.name}` : "Ajouter un projet"} />}
      <Filters path="/projects" fields={[
        { name: "search", label: "Nom", value: params.search },
        { name: "teamId", label: "Équipe", options: byName(teams), value: params.teamId },
      ]} />
      <div className="table-responsive">
        <table className="table align-middle">
          <thead><tr><th>Projet</th><th>Équipe</th><th>Environnements</th><th>Serveurs</th><th></th></tr></thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/projects/${p.id}`}>{p.name}</Link><div className="small text-secondary">{p.description}</div></td>
                <td>{p.team?.name}</td>
                <td>{p.environments?.map((e) => e.name).join(", ")}</td>
                <td>{p.servers?.length}</td>
                <td>{admin && <RowActions resource="projects" id={p.id} name={p.name} editHref={`/projects?edit=${p.id}`} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!projects.length && <p className="text-secondary">Aucun projet trouvé.</p>}
    </>
  );
}
