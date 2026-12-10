import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { connection } from "next/server";
import "./globals.css";
import {
  SHARE_DESCRIPTION,
  SHARE_TITLE,
  SITE_DESCRIPTION,
  SITE_NAME,
} from "@/lib/site";

const grotesk = localFont({
  src: "./fonts/SchibstedGrotesk-Variable.woff2",
  weight: "400 800",
  variable: "--font-grotesk",
  display: "swap",
});

const spectral = localFont({
  src: "./fonts/Spectral-Italic.woff2",
  weight: "400",
  style: "italic",
  variable: "--font-spectral",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  // The same container image can serve different origins without rebuilding.
  await connection();
  return {
    metadataBase: new URL(
      process.env.SITE_URL ?? process.env.APP_ORIGIN ?? "http://localhost:3000",
    ),
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: SHARE_TITLE,
      description: SHARE_DESCRIPTION,
      url: "/",
    },
    twitter: {
      card: "summary_large_image",
      title: SHARE_TITLE,
      description: SHARE_DESCRIPTION,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a2230",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${grotesk.variable} ${spectral.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
