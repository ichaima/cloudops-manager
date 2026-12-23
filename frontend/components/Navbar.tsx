import Link from "next/link";
import { logout } from "@/actions/auth";
import { getUser, isAdmin } from "@/lib/auth";

export default async function Navbar() {
  // Si l'API est coupée, la page affiche son propre message au lieu de planter.
  const user = await getUser().catch(() => null);
  if (!user) return null;
  const links = [
    ["/", "Dashboard"], ["/projects", "Projets"], ["/servers", "Serveurs"],
    ["/applications", "Applications"], ["/alerts", "Alertes"], ["/teams", "Équipes"],
    ...(isAdmin(user) ? [["/users", "Utilisateurs"]] : []),
  ];
  return (
    <nav className="topbar mb-4">
      <div className="container d-flex flex-wrap align-items-center gap-3 py-2">
        <Link className="brand" href="/">CloudOps Manager</Link>
        <div className="d-flex flex-wrap gap-3 me-auto">
          {links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
        </div>
        <Link href="/profile">{user.fullName} ({user.role})</Link>
        <form action={logout}><button className="btn btn-sm btn-outline-light">Se déconnecter</button></form>
      </div>
    </nav>
  );
}
