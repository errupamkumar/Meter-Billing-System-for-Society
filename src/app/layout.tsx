import type { Metadata } from 'next';
// Removed Geist font imports
// import { GeistSans } from 'geist/font/sans';
// import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Providers } from './providers'; // Import Providers

export const metadata: Metadata = {
  title: 'MeterMaestro',
  description: 'Apartment Meter Reading & Billing Application',
};

// Removed font variables
// const geistSans = GeistSans;
// const geistMono = GeistMono;

// Add suppressHydrationWarning to the html tag
// Add suppressHydrationWarning to the body tag as well
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      {/* Use default Tailwind font class */}
      <body
        className={`antialiased font-sans`}
        suppressHydrationWarning={true}
      >
        <Providers> {/* Wrap children with Providers */}
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
