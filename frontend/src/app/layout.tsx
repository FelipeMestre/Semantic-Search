import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Media Matching MVP",
  description: "Visual prototype for Honeyjar media matching workflows.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
