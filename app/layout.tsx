import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LEATI — Say it without the spotlight',
  description: 'A quieter place for honest, anonymous messages.',
  applicationName: 'LEATI',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
