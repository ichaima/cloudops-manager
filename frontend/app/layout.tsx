import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = { title: "CloudOps Manager", description: "Mini-console d’administration d’infrastructure" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Navbar />
        <main className="container pb-5">{children}</main>
      </body>
    </html>
  );
}
