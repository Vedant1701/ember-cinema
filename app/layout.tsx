import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ember • Movies & Series",
  description:
    "Discover independent films, animation, classic cinema and documentary series. Pick up wherever you left off.",
  icons: { icon: "/favicon.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
