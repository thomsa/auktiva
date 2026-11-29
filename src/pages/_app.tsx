import "@/styles/globals.css";
import "@/styles/christmas.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/ui/toast";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { useRouter } from "next/router";
import { UpdateBanner } from "@/components/common";
import { PaperDefs } from "@/components/paper/PaperDefs";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { AppProvider } from "@/contexts/AppContext";
import { Libre_Franklin } from "next/font/google";

// Self-hosted by next/font and served from /_next/static/media. latin-ext
// covers German, Hungarian and Polish glyphs.
const libreFranklin = Libre_Franklin({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-libre-franklin",
});

export default function App({
  Component,
  pageProps: { session, ...pageProps },
}: AppProps) {
  const router = useRouter();

  return (
    <>
      {/* Set on :root, not a wrapper, so portals inherit the font too */}
      <Head>
        {/* viewport-fit=cover makes iOS report env(safe-area-inset-bottom),
            which the phone tab bar, page padding and toasts use. Zoom stays
            enabled. */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
          key="viewport"
        />
      </Head>
      <style jsx global>{`
        :root {
          --font-libre-franklin: ${libreFranklin.style.fontFamily};
        }
      `}</style>
      <NextIntlClientProvider
        locale={router.locale}
        timeZone="Europe/Budapest"
        messages={pageProps.messages}
      >
        <SessionProvider session={session}>
          <AppProvider>
            <NotificationProvider>
              <ThemeProvider>
                <ToastProvider>
                  <UpdateBanner />
                  <PaperDefs />
                  <Component {...pageProps} />
                  <Analytics />
                </ToastProvider>
              </ThemeProvider>
            </NotificationProvider>
          </AppProvider>
        </SessionProvider>
      </NextIntlClientProvider>
    </>
  );
}
