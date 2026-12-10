import type { Metadata } from "next";
import { Cinzel, Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { OnboardingProvider } from "@/components/OnboardingProvider";
import { Sidebar } from "@/components/Sidebar";
import { THEME_INIT_SCRIPT } from "@/components/ui/theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: "700",
  variable: "--font-cinzel",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Moneta: learn investing by searching",
  description:
    "Search a glossary, investor answers and annual filings, one panel per source.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} ${cinzel.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="grid min-h-screen grid-cols-1 bg-bg font-sans text-base text-ink antialiased desk:grid-cols-[280px_minmax(0,1fr)]">
        <OnboardingProvider>
          <Sidebar />
          <div className="flex min-w-0 flex-col">
            {children}
            <p className="mx-4 mb-6 hidden items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1 font-mono text-xs text-muted squircle max-desk:flex">
              <span className="font-medium text-accent" aria-hidden="true">
                !
              </span>
              Educational project. Not financial advice.
            </p>
          </div>
        </OnboardingProvider>
      </body>
    </html>
  );
}
