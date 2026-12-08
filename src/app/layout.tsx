import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import {
  SHARE_DESCRIPTION,
  SHARE_TITLE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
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

// The homepage <title> is asserted by the publish smoke test; keep it exact.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
      <body>
        {/*
          Design contract. THESIS: a fjord chart, where the live workspace is
          the moving surface and the official submission is the fixed sounding
          judges rely on. OWN-WORLD: nautical-chart and coastal-route grammar:
          isobath contours, harbour markers, ferry-timetable rows, plate frames.
          STORY: a team drifts on live water, then drops one plumb line to
          depth. FIRST VIEWPORT: deep-fjord hero with the U-valley chart and
          one red sounding. FORM: static SSR markup plus CSS; survives the
          production build with no client-only art.
        */}
        {children}
      </body>
    </html>
  );
}
