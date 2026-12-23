import Link from "next/link";
export default function NotFound() {
  return <div className="text-center py-5"><h1 className="h4">Élément introuvable</h1><Link href="/">Retour au dashboard</Link></div>;
}
