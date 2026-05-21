import type { Metadata } from "next";
import { Montserrat_Alternates } from "next/font/google";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeProvider";

import Progress from "@/components/Progress";
import { Toaster } from "@/components/ui/toaster";

import "./globals.css";

const inter = Montserrat_Alternates({ weight: "500", subsets: ["cyrillic"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://www.smartsafar.site"),
  title: {
    default: "SmartSafar - Your Smart Travel Companion",
    template: "%s | SmartSafar - Your Smart Travel Companion",
  },
  description:
    "SmartSafar provides intelligent travel suggestions, personalized itineraries, and seamless trip planning. Plan your perfect trip with ease.",
  keywords:
    "smart safar, travel planner, AI travel planner, smart travel, travel suggestions, destination insights, personalized itineraries, trip planning",
  openGraph: {
    title: "SmartSafar - Your Smart Travel Companion",
    description:
      "SmartSafar provides intelligent travel suggestions, personalized itineraries, and seamless trip planning. Plan your perfect trip with ease.",
    url: "https://www.smartsafar.site",
    type: "website",
    siteName: "SmartSafar",
    images: [
      {
        url: "opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "SmartSafar",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>{children}</AuthProvider>
          <Progress />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
