import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ViewModeProvider } from "@/components/ViewModeProvider"; // OC — user-only/admin view mode context

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Car Driving School",
  description:
    "Find expert driving instructors near you, check open slots, and book lessons with AI assistance.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* <body className="min-h-full flex flex-col">{children}</body> — OC: replaced to wrap children with ViewModeProvider; delete this line after review manually */}
      <body className="min-h-full flex flex-col">{/* OC — wrap app in ViewModeProvider */}<ViewModeProvider>{children}</ViewModeProvider></body>{/* OC — end ViewModeProvider */}
    </html>
  );
}
