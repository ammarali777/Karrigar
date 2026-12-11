import type { Metadata } from 'next';
import './globals.css';
import './responsive.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
export const metadata: Metadata = { title: { default: 'KAARIGAR — Find work. Hire right.', template: '%s | KAARIGAR' }, description: 'A trusted local marketplace for skilled work in Islamabad and Rawalpindi.', applicationName: 'KAARIGAR', robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" data-scroll-behavior="smooth"><body><SiteHeader />{children}<SiteFooter /></body></html>; }
