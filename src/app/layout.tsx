import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ReactScanProvider } from "@/components/react-scan-provider";
import { MarketProvider } from "@/components/market-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Live Market",
  description: "Real-time crypto market data",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ReactScanProvider />
        <MarketProvider>{children}</MarketProvider>
      </body>
    </html>
  );
}
