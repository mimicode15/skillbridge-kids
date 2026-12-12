import type { Metadata } from "next";
import { Fredoka, Noto_Sans_Thai, Playfair_Display } from "next/font/google";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  display: "swap",
});

const noto = Noto_Sans_Thai({
  subsets: ["latin", "thai"],
  variable: "--font-noto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SkillBridge Kids",
  description: "2 players. 1 simulation. Real skills learned.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${playfair.variable} ${fredoka.variable} ${noto.variable} h-full`}>
      <body className="min-h-full bg-[#FAF6EE] font-sans text-[#3A3158] antialiased">
        <ConvexClientProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
