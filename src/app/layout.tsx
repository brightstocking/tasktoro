import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Task Toro - Construction Project Manager",
  description:
    "Slim and strong project management for construction professionals",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
