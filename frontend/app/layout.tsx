import type { Metadata } from "next";
import { Cinzel, Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { OnboardingProvider } from "@/components/OnboardingProvider";
import { Sidebar } from "@/components/Sidebar";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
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
      className={`${inter.variable} ${jetbrainsMono.variable} ${cinzel.variable}`}
    >
      <body>
        <OnboardingProvider>
          <Sidebar />
          <div className="main">
            {children}
            <p className="disclaimer disclaimer-mobile">
              <span className="badge-glyph" aria-hidden="true">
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
