import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Zaloguj się" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser(); const { next } = await searchParams; if (user) redirect(next ?? "/");
  return <main className="container-reading py-8 sm:py-14"><p className="eyebrow">Konto użytkownika</p><h1 className="tp-page-title mt-2">Zaloguj się</h1><p className="tp-page-lead">Konto jest potrzebne do zadawania pytań, obserwowania posłów i otrzymywania powiadomień. Dane publiczne możesz przeglądać bez logowania.</p><div className="mt-6 max-w-lg sm:mt-8"><LoginForm nextPath={next} /></div></main>;
}
