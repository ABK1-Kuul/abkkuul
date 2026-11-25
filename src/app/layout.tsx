import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import { profile } from "@/data/profile";
import "./globals.css";

const sans = Instrument_Sans({ variable: "--font-sans", subsets: ["latin"] });
const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://abkkuul.dev"),
  title: `${profile.name} (${profile.brand}) – ${profile.role}`,
  description: profile.introduction,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: profile.brand,
    title: `${profile.name} – ${profile.role}`,
    description: profile.headline,
  },
  twitter: { card: "summary_large_image" },
};
