import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import SkipLink from "@/components/SkipLink";
import "./globals.css";
import "./after-hours.css";

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});
const fontDisplay = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-display",
  weight: "500",
  style: ["normal", "italic"],
  display: "swap",
});

const siteUrl = "https://felixny.github.io";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "After Hours · Felix Nampanya",
    template: "%s · Felix Nampanya",
  },
  description:
    "An interactive portfolio by Felix Nampanya featuring Evenmint, Utamado, Floating Scratchpad, PulsePoint, InkFlow, Maple, and Arkanoid.",
  keywords: [
    "Felix Nampanya",
    "software engineer",
    "Evenmint",
    "Utamado",
    "Floating Scratchpad",
    "PulsePoint",
    "InkFlow",
    "Maple",
    "Arkanoid",
    "Boston",
  ],
  authors: [{ name: "Felix Nampanya", url: siteUrl }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Felix Nampanya",
    title: "After Hours · Felix Nampanya",
    description:
      "Explore seven software projects in a Three.js apartment at dusk.",
  },
  twitter: {
    card: "summary_large_image",
    title: "After Hours · Felix Nampanya",
    description:
      "Seven projects by Felix Nampanya, set in a Three.js apartment at dusk.",
  },
  icons: {
    icon: "/favicon.ico",
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${fontSans.variable} ${fontDisplay.variable} font-sans ah-site`}>
        <SkipLink />
        <header className="ah-site-header">
          <div className="ah-shell ah-header-inner">
            <Link className="ah-brand" href="/" aria-label="Felix Nampanya, home"><span aria-hidden="true">FN</span><strong>Felix Nampanya</strong></Link>
            <nav aria-label="Main navigation">
              <Link href="/#work">Work</Link>
              <Link href="/resume/">Résumé</Link>
              <a href="mailto:felixynx@gmail.com">Contact <ArrowUpRight size={13} aria-hidden /></a>
            </nav>
          </div>
        </header>
        {children}
        <footer className="ah-site-footer ah-shell">
          <p>Felix Nampanya <span>· Boston, MA</span></p>
          <div>
            <a href="https://github.com/felixny">GitHub <ArrowUpRight size={13} aria-hidden /></a>
            <a href="https://www.linkedin.com/in/felixny/">LinkedIn <ArrowUpRight size={13} aria-hidden /></a>
            <a href="mailto:felixynx@gmail.com">Email <ArrowUpRight size={13} aria-hidden /></a>
          </div>
        </footer>
      </body>
    </html>
  );
}
