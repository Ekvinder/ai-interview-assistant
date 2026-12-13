import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MeetSpace — Video Meetings & Collaborative Workspace",
  description:
    "Modern HD video conferencing, real-time collaborative whiteboard, screen annotations, breakout rooms, and AI interview preparation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <TooltipProvider>
          {children}
          <Toaster
            theme="dark"
            richColors
            position="top-right"
            toastOptions={{
              className: "border border-border bg-popover text-popover-foreground shadow-xl",
            }}
          />
        </TooltipProvider>
      </body>
    </html>
  );
}
