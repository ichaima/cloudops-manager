import ProfileForm from "@/components/ProfileForm";
import { requireUser } from "@/lib/auth";

export default async function Profile() {
  const user = await requireUser();
  return (
    <>
      <h1 className="h3">Mon profil</h1>
      <p>{user.email}, rôle {user.role}. Équipes : {user.teams?.map((t) => t.name).join(", ") || "aucune"}.</p>
      <ProfileForm fullName={user.fullName} />
    </>
  );
}
