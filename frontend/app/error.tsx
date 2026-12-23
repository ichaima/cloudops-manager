"use client"; // un error boundary est forcément un composant client
import { startTransition } from "react";
import { useRouter } from "next/navigation";
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  // Recharge les données du serveur, pas seulement l'affichage.
  const retry = () => startTransition(() => { router.refresh(); reset(); });
  return (
    <div className="alert alert-danger">
      <p className="fw-semibold">La page n&apos;a pas pu être chargée. Vérifiez que l&apos;API est démarrée.</p>
      <button className="btn btn-sm btn-outline-danger" onClick={retry}>Réessayer</button>
    </div>
  );
}
