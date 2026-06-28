import "./globals.css";
import { ReactNode } from "react";

export const metadata = {
  title: "Auto-TA: Exam Generation System",
  description: "AI-powered academic exam generation and review system.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
