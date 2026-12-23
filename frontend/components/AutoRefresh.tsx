"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Mise à jour périodique : les Server Components sont recalculés sans recharger la page.
export default function AutoRefresh({ seconds = 10 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), seconds * 1000);
    return () => clearInterval(timer);
  }, [router, seconds]);
  return <p className="text-secondary small">Actualisation automatique toutes les {seconds} s</p>;
}
