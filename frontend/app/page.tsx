import AlertTable from "@/components/AlertTable";
import AutoRefresh from "@/components/AutoRefresh";
import { BarChart, LineChart } from "@/components/Charts";
import Filters from "@/components/Filters";
import { canOperate, get, requireUser } from "@/lib/auth";
import { byName, query } from "@/lib/forms";
import type { Dashboard, Project } from "@/lib/types";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const params = await searchParams;
  const [data, projects] = await Promise.all([
    get<Dashboard>(`/dashboard${query(params, ["projectId"])}`),
    get<Project[]>("/projects"),
  ]);
  const c = data.counters;
  const counters = [
    ["Projets", c.projects],
    ["Serveurs en marche", `${c.serversRunning} / ${c.servers}`],
    ["Applications", c.applications],
    ["Applications en erreur", c.applicationsInError],
    ["Alertes actives", c.activeAlerts],
    ["Disponibilité (10 min)", data.availability === null ? "n/a" : `${data.availability} %`],
  ];
  return (
    <>
      <h1 className="h3">Dashboard</h1>
      <AutoRefresh />
      <Filters path="/" fields={[{ name: "projectId", label: "Projet", options: byName(projects), value: params.projectId }]} />
      <div className="row g-3 mb-4">
        {counters.map(([label, value]) => (
          <div className="col-6 col-md-4 col-xl-2" key={label}>
            <div className="card card-body h-100 counter"><strong>{value}</strong>{label}</div>
          </div>
        ))}
      </div>
      <section className="card card-body mb-4">
        <h2 className="h6">Moyenne CPU et RAM des serveurs</h2>
        <LineChart points={data.history} />
      </section>
      <div className="row g-3 mb-4">
        <div className="col-md-6"><section className="card card-body h-100"><h2 className="h6">Serveurs par fournisseur</h2><BarChart data={data.serversByProvider} /></section></div>
        <div className="col-md-6"><section className="card card-body h-100"><h2 className="h6">Alertes actives par gravité</h2><BarChart data={data.alertsBySeverity} /></section></div>
      </div>
      <h2 className="h5">Dernières alertes actives</h2>
      <AlertTable alerts={data.recentAlerts} operate={canOperate(user)} />
    </>
  );
}
