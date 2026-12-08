import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenInnovation",
  description: "A platform for running complete innovation events.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
