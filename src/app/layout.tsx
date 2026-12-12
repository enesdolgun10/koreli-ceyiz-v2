import type { Metadata, Viewport } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

// latin-ext şart: ğ, ş, ı, İ bu alt kümede.
const playfair = Playfair_Display({ subsets: ["latin", "latin-ext"], variable: "--font-playfair", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin", "latin-ext"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Balıkesir çeyiz mağazası, çeyiz seti ve nevresim | Koreli Çeyiz",
    template: "%s | Koreli Çeyiz",
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: site.name,
    images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Koreli Çeyiz, Balıkesir" }],
  },
  twitter: { card: "summary_large_image" },
  ...(process.env.GOOGLE_SITE_VERIFICATION && { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }),
};

export const viewport: Viewport = { themeColor: "#fbf9f6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${playfair.variable} ${montserrat.variable} antialiased`}>
      <body className="min-h-dvh [--header:4.75rem] sm:[--header:5.5rem]">{children}</body>
    </html>
  );
}
