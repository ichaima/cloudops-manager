import Link from "next/link";
import { notFound } from "next/navigation";
import Badge from "@/components/Badge";
import ResourceForm, { Field } from "@/components/ResourceForm";
import RowActions from "@/components/RowActions";
import { APIError } from "@/lib/api";
import { get, isAdmin, requireUser } from "@/lib/auth";
import { options } from "@/lib/forms";
import type { Project } from "@/lib/types";

export default async function ProjectDetail({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }>;
}) {
  const admin = isAdmin(await requireUser());
  const { id } = await params;
  const { edit: editId } = await searchParams;
  let project: Project;
  try {
    project = await get<Project>(`/projects/${Number(id)}`);
  } catch (e) {
    if (e instanceof APIError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
  const path = `/projects/${project.id}`;
  const edit = project.environments?.find((e) => e.id === Number(editId));
  const fields: Field[] = [
    { name: "name", label: "Nom", value: edit?.name },
    { name: "type", label: "Type", type: "select", options: options(["DEV", "STAGING", "PROD"]), value: edit?.type },
    { name: "projectId", label: "Projet", type: "select", options: [{ value: project.id, label: project.name }], value: project.id },
  ];
  return (
    <>
      <h1 className="h3">{project.name}</h1>
      <p>{project.description}</p>
      <p>Équipe {project.team?.name} : {project.team?.members?.map((m) => m.fullName).join(", ") || "aucun membre"}</p>
      <h2 className="h5">Environnements</h2>
      {admin && <ResourceForm key={edit?.id ?? "new"} resource="environments" id={edit?.id} fields={fields} back={path} title={edit ? `Modifier ${edit.name}` : "Ajouter un environnement"} />}
      <table className="table align-middle">
        <thead><tr><th>Nom</th><th>Type</th><th></th></tr></thead>
        <tbody>
          {project.environments?.map((e) => (
            <tr key={e.id}>
              <td>{e.name}</td><td>{e.type}</td>
              <td>{admin && <RowActions resource="environments" id={e.id} name={e.name} editHref={`${path}?edit=${e.id}`} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2 className="h5">Serveurs</h2>
      <ul className="list-group">
        {project.servers?.map((s) => (
          <li key={s.id} className="list-group-item d-flex justify-content-between">
            <Link href={`/servers/${s.id}`}>{s.name}</Link><Badge value={s.status} />
          </li>
        ))}
        {!project.servers?.length && <li className="list-group-item">Aucun serveur.</li>}
      </ul>
    </>
  );
}
