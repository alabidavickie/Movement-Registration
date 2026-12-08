import { Manrope, Unbounded } from "next/font/google";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });
const body = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-body", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://movement-sable.vercel.app";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: "Register | The Movement",
  description: "The Movement is a family in the Web3 space focused on knowledge, growth, impact and opportunity. Register to join us live on X Spaces.",
  openGraph: {
    title: "Join The Movement",
    description: "Registration is open. Community members and guests are welcome.",
    url: siteUrl,
    siteName: "The Movement",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Join The Movement", description: "Registration is open. Community members and guests are welcome." },
};

export const viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
