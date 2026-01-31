import type { Metadata } from "next";
import { Outfit, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";

const outfit = Outfit({ 
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LeadGen.ai - AI-Powered Lead Generation",
  description: "Find and enrich business leads using Google Maps and AI. Generate high-quality leads with email, phone, and contact information.",
  keywords: ["lead generation", "google maps scraper", "business leads", "AI enrichment"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link 
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Outlined" 
          rel="stylesheet" 
        />
      </head>
      <body className={`${outfit.variable} ${bricolage.variable} font-sans antialiased`}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
