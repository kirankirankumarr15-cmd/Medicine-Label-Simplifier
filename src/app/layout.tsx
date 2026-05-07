import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MedSimplify — Medicine Label Simplifier",
  description: "Simplifying complex medicine labels into clear, human-friendly instructions using AI.",
};

import { LanguageProvider } from "@/components/LanguageProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-gray-50 text-gray-900 font-sans" suppressHydrationWarning>
        <Providers>
          <LanguageProvider>
            <main className="flex-1 max-w-md w-full mx-auto bg-white shadow-xl min-h-screen relative overflow-hidden">
              {children}
            </main>
          </LanguageProvider>
        </Providers>
      </body>
    </html>
  );
}
