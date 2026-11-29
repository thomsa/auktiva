import { Html, Head, Main, NextScript } from "next/document";
import { seasonScript } from "@/lib/season";

// One inline script before first paint: the season first (from
// src/lib/season.ts, which also reads the `auktiva-season` override), then
// the theme, unchanged.
const themeScript = `
(function() {
  ${seasonScript}

  try {
    var theme = localStorage.getItem('auktiva-theme') || 'system';
    var resolved = theme;
    if (theme === 'system') {
      resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
  } catch (e) {}
})();
`;

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head />
      <body className="antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
