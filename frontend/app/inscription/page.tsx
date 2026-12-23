import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { getUser } from "@/lib/auth";

export default async function Inscription() {
  if (await getUser()) redirect("/");
  return <AuthForm signup />;
}
