import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'AI Media Studio', description: 'Text→Image, Image→Image, and Image→Video (Veo 3)' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-zinc-50 text-zinc-900 antialiased">{children}</body>
    </html>
  );
}