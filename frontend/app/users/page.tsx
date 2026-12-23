import { redirect } from "next/navigation";
import ResourceForm, { Field } from "@/components/ResourceForm";
import RowActions from "@/components/RowActions";
import { get, isAdmin, requireUser } from "@/lib/auth";
import { options } from "@/lib/forms";
import type { User } from "@/lib/types";

export default async function Users({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  if (!isAdmin(await requireUser())) redirect("/");
  const users = await get<User[]>("/users");
  const { edit: editId } = await searchParams;
  const edit = users.find((u) => u.id === Number(editId));
  const fields: Field[] = [
    { name: "fullName", label: "Nom complet", value: edit?.fullName },
    { name: "email", label: "E-mail", type: "email", value: edit?.email },
    { name: "password", label: edit ? "Nouveau mot de passe (facultatif)" : "Mot de passe", type: "password", required: !edit },
    { name: "role", label: "Rôle", type: "select", options: options(["ADMIN", "DEVOPS", "VIEWER"]), value: edit?.role },
  ];
  return (
    <>
      <h1 className="h3">Utilisateurs et rôles</h1>
      <ResourceForm key={edit?.id ?? "new"} resource="users" id={edit?.id} fields={fields} back="/users" title={edit ? `Modifier ${edit.fullName}` : "Ajouter un utilisateur"} />
      <table className="table align-middle">
        <thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th></th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.fullName}</td><td>{u.email}</td><td>{u.role}</td>
              <td><RowActions resource="users" id={u.id} name={u.fullName} editHref={`/users?edit=${u.id}`} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
