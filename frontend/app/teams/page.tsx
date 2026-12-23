import ResourceForm, { Field } from "@/components/ResourceForm";
import RowActions from "@/components/RowActions";
import { get, isAdmin, requireUser } from "@/lib/auth";
import type { Team, User } from "@/lib/types";

export default async function Teams({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const admin = isAdmin(await requireUser());
  const teams = await get<Team[]>("/teams");
  const users = admin ? await get<User[]>("/users") : [];
  const { edit: editId } = await searchParams;
  const edit = teams.find((t) => t.id === Number(editId));
  const fields: Field[] = [
    { name: "name", label: "Nom", value: edit?.name },
    { name: "memberIds", label: "Membres (Ctrl + clic pour plusieurs)", type: "multiselect", options: users.map((u) => ({ value: u.id, label: `${u.fullName} (${u.role})` })), value: edit?.members?.map((m) => m.id) },
  ];
  return (
    <>
      <h1 className="h3">Équipes</h1>
      {admin && <ResourceForm key={edit?.id ?? "new"} resource="teams" id={edit?.id} fields={fields} back="/teams" title={edit ? `Modifier ${edit.name}` : "Ajouter une équipe"} />}
      <table className="table align-middle">
        <thead><tr><th>Équipe</th><th>Membres</th><th>Projets</th><th></th></tr></thead>
        <tbody>
          {teams.map((t) => (
            <tr key={t.id}>
              <td>{t.name}</td>
              <td>{t.members?.map((m) => m.fullName).join(", ")}</td>
              <td>{t.projects?.map((p) => p.name).join(", ")}</td>
              <td>{admin && <RowActions resource="teams" id={t.id} name={t.name} editHref={`/teams?edit=${t.id}`} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
