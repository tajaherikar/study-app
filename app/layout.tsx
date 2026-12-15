import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Header from "@/components/Header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "StudyHub | Full-Stack Learning Path",
  description:
    "Study development topics, practice JavaScript, Java, C, and C++, and prepare with interview questions and answers.",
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
        <Header />
        <main className="flex-1">
          {children}
        </main>
        <footer className="site-footer">
          <div className="footer-inner">
            <span>StudyHub</span>
            <nav className="footer-links" aria-label="Footer navigation">
              <Link href="/topics">Topics</Link>
              <Link href="/interview">Interview Q&amp;A</Link>
              <Link href="/playground">Playground</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
