import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ToastProvider } from "@/components/ui/Toast";
import { getCurrentUser } from "@/lib/auth";
import { SITE_DOMAIN, SITE_NAME } from "@/lib/constants";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://twojparlament.pl"),
  title: {
    default: `${SITE_NAME} — dane o pracy Sejmu`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Dane o pracy Sejmu RP: posłowie, głosowania, aktywność i publiczne pytania obywateli.",
  applicationName: SITE_DOMAIN,
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
    locale: "pl_PL",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="pl" className={inter.variable}>
      <body className="flex min-h-screen flex-col bg-[var(--color-paper-0)] font-sans text-[var(--color-ink-900)] antialiased">
        <ToastProvider>
          <Navbar user={user} />
          <div className="flex-1">{children}</div>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
