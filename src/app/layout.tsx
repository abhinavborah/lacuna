import type { Metadata } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import { ReactLenis } from "lenis/react";
import { ThemeProvider } from "next-themes";
import { PageScrollbar } from "@/components/page-scrollbar";
import seal from "@/assets/seal.webp";
import "lenis/dist/lenis.css";
import "./globals.css";

const sans = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"] });
const serif = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Lacuna", template: "%s | Lacuna" },
  description: "Finds the refusals in a claim file that never got a letter. Prototype with synthetic claims.",
  icons: { icon: { url: seal.src, type: "image/webp" } },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} antialiased`} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <ReactLenis root options={{ allowNestedScroll: true, anchors: true }} />
          {children}
          <PageScrollbar />
        </ThemeProvider>
      </body>
    </html>
  );
}
