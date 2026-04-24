import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MailScan — Email Intelligence Dashboard",
  description: "Gmail IMAP analytics: SPF, DKIM, DMARC, IP extraction, spam detection",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
