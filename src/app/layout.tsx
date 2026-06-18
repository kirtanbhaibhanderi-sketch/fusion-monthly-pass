import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cinema Monthly Pass',
  description: 'Digital monthly pass system for cinema lovers',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main className="container">
          {children}
        </main>
      </body>
    </html>
  );
}
