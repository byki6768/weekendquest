import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const notoJp = Noto_Sans_JP({
  variable: "--font-noto-jp",
  weight: ["400", "500", "700", "800"],
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: "Weekend Quest! - What should I do this weekend?",
  description:
    "Swipe, spin and tear your way to the perfect weekend. A playful card-wallet app that recommends your next weekend quest.",
  applicationName: "Weekend Quest!",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "Weekend Quest!", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FBF8F4",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${notoJp.variable} h-full`} suppressHydrationWarning>
      <head>
        {/* Pretendard (Korean) - variable font loaded from the public CDN with system fallbacks. */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
