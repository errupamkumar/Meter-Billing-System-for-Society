import type { MetadataRoute } from 'next';

// PWA manifest (served at /manifest.webmanifest).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MeterMaestro — Society Management',
    short_name: 'MeterMaestro',
    description: 'Billing, bookings, community and notices for your housing society.',
    // Signed-in users are sent from /login straight to their portal.
    start_url: '/login',
    display: 'standalone',
    background_color: '#fafafa',
    theme_color: '#0f766e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}
