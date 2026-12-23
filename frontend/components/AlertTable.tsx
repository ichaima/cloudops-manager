import { changeAlert } from "@/actions/crud";
import type { Alert } from "@/lib/types";
import Badge from "./Badge";

const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("fr-FR", { timeZone: process.env.APP_TIMEZONE ?? "Africa/Tunis" }) : "";

export default function AlertTable({ alerts, operate }: { alerts: Alert[]; operate: boolean }) {
  if (!alerts.length) return <p className="text-secondary">Aucune alerte.</p>;
  return (
    <div className="table-responsive">
      <table className="table align-middle">
        <thead><tr><th>Incident</th><th>Gravité</th><th>État</th><th>Créée</th><th>Résolue</th><th></th></tr></thead>
        <tbody>
          {alerts.map((a) => (
            <tr key={a.id}>
              <td>{a.message}</td>
              <td><Badge value={a.severity} /></td>
              <td><Badge value={a.status} /></td>
              <td>{date(a.createdAt)}</td>
              <td>{date(a.resolvedAt)}</td>
              <td className="text-end text-nowrap">
                {operate && a.status === "OPEN" && (
                  <form className="d-inline" action={changeAlert.bind(null, a.id, "acknowledge")}>
                    <button className="btn btn-sm btn-outline-secondary me-2">Acquitter</button>
                  </form>
                )}
                {operate && a.status !== "RESOLVED" && (
                  <form className="d-inline" action={changeAlert.bind(null, a.id, "resolve")}>
                    <button className="btn btn-sm btn-outline-success">Résoudre</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
