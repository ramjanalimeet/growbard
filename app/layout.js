import '@fontsource-variable/noto-sans-bengali';
import './globals.css';

export const metadata = {
  title: 'Growbard',
  icons: { icon: '/assets/growbard-mark.svg' },
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <body>{children}</body>
    </html>
  );
}
