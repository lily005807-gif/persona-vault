import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { EazoProvider } from "@eazo/sdk/react";
import { cn } from "@/utils/utils";
import { Toaster } from "@/components/ui/sonner";
import { UserSyncEffect } from "@/components/user-profile/user-sync-effect";
import { BottomTabBar, SidebarNav } from "@/components/nav";
import { I18nProvider } from "@/lib/i18n/useI18n";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const SITE_URL = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : undefined;

const SITE_TITLE = "Persona Vault";
const SITE_DESCRIPTION = "Personal privacy and multi-persona management tool. Keep your identities isolated across different social scenarios.";

export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  icons: { icon: "https://eazo.ai/favicon.ico" },
  openGraph: {
    type: "website",
    siteName: "Persona Vault",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "zh_CN",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={cn("h-full antialiased font-sans", geist.variable)}>
      <body className="min-h-svh flex flex-col bg-[#F4F8FC] dark:bg-[#0F172A]">
        <EazoProvider>
          <I18nProvider>
            <UserSyncEffect />
            <div className="flex min-h-svh">
              <SidebarNav />
              <main className="flex-1 md:ml-60 pb-16 md:pb-0 min-h-svh">
                {children}
              </main>
              <BottomTabBar />
            </div>
            <Toaster />
          </I18nProvider>
        </EazoProvider>
      </body>
    </html>
  );
}
