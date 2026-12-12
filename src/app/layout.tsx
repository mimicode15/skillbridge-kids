import type { Metadata } from "next";
import { Fredoka, Noto_Sans_Thai_Looped } from "next/font/google";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  display: "swap",
});

const notoLooped = Noto_Sans_Thai_Looped({
  subsets: ["latin", "thai"],
  variable: "--font-noto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SkillBridge AI",
  description: "2 players. 1 simulation. Real skills learned.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fredoka.variable} ${notoLooped.variable} h-full`}>
      <body className="min-h-full bg-[#FFF6E5] font-sans text-[#143028] antialiased">
        <ConvexClientProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
