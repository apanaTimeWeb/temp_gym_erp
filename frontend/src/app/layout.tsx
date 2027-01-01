import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { QueryProvider } from "@/providers/QueryProvider";
import { IntlProvider } from "@/providers/IntlProvider";
import { appLocale } from "@/i18n/locale";
import { activeMessages } from "@/i18n/active_messages";

/** SINGLE SOURCE OF TRUTH for UI/body/tabular-data typeface (WEB_FRONTEND_UI_UX_DESIGN.md). */
const appSans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-app-sans",
  display: "swap",
});

/** SINGLE SOURCE OF TRUTH for display/heading/KPI typeface paired with Inter. */
const appHeading = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-app-heading",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Smart Gym 360 | ERP",
  description: "Enterprise Gym Management & Operations Platform",
  icons: {
    icon: [
      { url: "/gym-brand-icon.svg?v=2", type: "image/svg+xml" },
      { url: "/favicon.ico?v=2", sizes: "32x32" },
    ],
    shortcut: "/gym-brand-icon.svg?v=2",
    apple: "/gym-brand-icon.svg?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={appLocale} className={`${appSans.variable} ${appHeading.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('theme') === 'light') {
                  document.documentElement.classList.remove('dark');
                } else {
                  document.documentElement.classList.add('dark');
                }
              } catch (_) {
                document.documentElement.classList.add('dark');
              }
            `,
          }}
        />
      </head>
      <body className="min-h-screen font-sans bg-page text-text-primary antialiased selection:bg-primary-subtle selection:text-primary">
        <IntlProvider locale={appLocale} messages={activeMessages}>
          <QueryProvider>
            <Suspense fallback={null}>
              {children}
            </Suspense>
          </QueryProvider>
        </IntlProvider>
      </body>
    </html>
  );
}
