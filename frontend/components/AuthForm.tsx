"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, register } from "@/actions/auth";

export default function AuthForm({ signup = false }: { signup?: boolean }) {
  const [state, action, pending] = useActionState(signup ? register : login, {});
  const fields = [
    ...(signup ? [["fullName", "Nom complet", "text"]] : []),
    ["email", "Adresse e-mail", "email"],
    ["password", signup ? "Mot de passe (8 caractères minimum)" : "Mot de passe", "password"],
  ];
  return (
    <div className="narrow mx-auto py-5">
      <h1 className="h3">CloudOps Manager</h1>
      <h2 className="h5 mb-4">{signup ? "Créer un compte" : "Connexion"}</h2>
      <form action={action}>
        {state.error && <p className="alert alert-danger py-2" role="alert">{state.error}</p>}
        {fields.map(([name, label, type]) => (
          <div className="mb-3" key={name}>
            <label className="form-label" htmlFor={name}>{label}</label>
            <input className="form-control" id={name} name={name} type={type} required minLength={signup && type === "password" ? 8 : undefined} />
          </div>
        ))}
        <button className="btn btn-primary w-100" disabled={pending}>{pending ? "Un instant…" : signup ? "Créer le compte" : "Se connecter"}</button>
      </form>
      <p className="mt-3">
        <Link href={signup ? "/login" : "/inscription"}>{signup ? "J’ai déjà un compte" : "Créer un compte (lecture seule)"}</Link>
      </p>
    </div>
  );
}
