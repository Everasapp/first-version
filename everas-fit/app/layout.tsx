import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PRODUCT } from "@/src/content/product";
import { OFFICIAL_ORIGIN } from "@/src/content/site";
import { ServiceWorkerRegister } from "@/src/components/layout/ServiceWorkerRegister";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(OFFICIAL_ORIGIN),
  applicationName: PRODUCT.name,
  title: {
    default: `${PRODUCT.name} · ${PRODUCT.taglineIt}`,
    template: `%s · ${PRODUCT.name}`,
  },
  description: PRODUCT.welcomeIntro,
  manifest: "/manifest.webmanifest",
  alternates: {
    canonical: "/",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: PRODUCT.name,
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/favicon-v13.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-48-v13.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/icon-192-v13.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512-v13.png", sizes: "512x512", type: "image/png" },
    ],
    // Prefer root + versioned URL: iOS caches apple-touch by absolute path aggressively.
    apple: [
      { url: "/apple-touch-icon-v13.png", sizes: "180x180", type: "image/png" },
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1026",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={inter.variable}>
      <body className="min-h-dvh bg-[var(--ef-bg)] antialiased">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
