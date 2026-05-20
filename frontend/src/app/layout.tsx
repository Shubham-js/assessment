import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import ToasterProvider from '@/components/ToasterProvider';

export const metadata: Metadata = {
  title: 'HireIT — Applicant Tracking System',
  description: 'Manage your recruitment pipeline with HireIT',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AuthProvider>{children}</AuthProvider>
        <ToasterProvider />
      </body>
    </html>
  );
}
