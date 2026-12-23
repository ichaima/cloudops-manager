"use client";
import { useActionState } from "react";
import { updateProfile } from "@/actions/auth";

export default function ProfileForm({ fullName }: { fullName: string }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  return (
    <form action={action} className="narrow">
      {state.error && <p className="alert alert-danger py-2" role="alert">{state.error}</p>}
      {state.success && <p className="alert alert-success py-2" role="status">{state.success}</p>}
      <label className="form-label" htmlFor="fullName">Nom complet</label>
      <input className="form-control mb-3" id="fullName" name="fullName" defaultValue={fullName} required />
      <label className="form-label" htmlFor="currentPassword">Mot de passe actuel (pour le changer)</label>
      <input className="form-control mb-3" id="currentPassword" name="currentPassword" type="password" />
      <label className="form-label" htmlFor="newPassword">Nouveau mot de passe</label>
      <input className="form-control mb-3" id="newPassword" name="newPassword" type="password" minLength={8} />
      <button className="btn btn-primary" disabled={pending}>Enregistrer</button>
    </form>
  );
}
