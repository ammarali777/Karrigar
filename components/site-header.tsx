'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';

const navigationLinks = [
  { href: '/providers', label: 'Find professionals' },
  { href: '/jobs', label: 'Find work' },
  { href: '/offers', label: 'Offers' },
  { href: '/#services', label: 'Services' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/provider', label: 'For providers' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navigationRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    navigationRef.current?.querySelector<HTMLElement>('a, button')?.focus();

    function handleMenuKeydown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
      if (event.key !== 'Tab') return;

      const focusable = navigationRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function closeOnDesktopResize() {
      if (window.innerWidth > 920) setMenuOpen(false);
    }

    window.addEventListener('keydown', handleMenuKeydown);
    window.addEventListener('resize', closeOnDesktopResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleMenuKeydown);
      window.removeEventListener('resize', closeOnDesktopResize);
      if (window.innerWidth <= 920) menuButtonRef.current?.focus();
    };
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  if (pathname === '/dashboard' || pathname === '/admin' || pathname.startsWith('/admin/')) return null;

  return (
    <>
      <header className="site-header">
        <div className="container site-header-inner">
          <Link href="/" aria-label="KAARIGAR home" className="site-header-brand">
            <Image src="/kaarigar-green-logo.png" alt="KAARIGAR" width={132} height={76} priority />
          </Link>
          <nav className="site-header-links hidden-mobile" aria-label="Main navigation">
            {navigationLinks.map(link => <Link href={link.href} key={link.href}>{link.label}</Link>)}
          </nav>
          <div className="site-header-actions">
            <Link href="/dashboard" className="btn btn-outline">My workspace</Link>
            <Link href="/jobs/new" className="btn btn-primary">Post a job <span aria-hidden>↗</span></Link>
          </div>
          <button
            ref={menuButtonRef}
            className="mobile-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen(open => !open)}
          >
            {menuOpen ? <X size={23} aria-hidden /> : <Menu size={23} aria-hidden />}
          </button>
        </div>
      </header>
      <div className={`mobile-navigation${menuOpen ? ' is-open' : ''}`} aria-hidden={!menuOpen} inert={!menuOpen}>
        <button className="mobile-navigation-backdrop" type="button" aria-label="Close navigation menu" onClick={closeMenu} />
        <nav className="mobile-navigation-panel" id="mobile-navigation" aria-label="Mobile navigation" ref={navigationRef}>
          <div className="mobile-navigation-heading">
            <span>Explore KAARIGAR</span>
            <button type="button" className="mobile-navigation-close" aria-label="Close navigation menu" onClick={closeMenu}><X size={22} aria-hidden /></button>
          </div>
          {navigationLinks.map(link => <Link href={link.href} key={link.href} onClick={closeMenu}>{link.label}</Link>)}
          <Link href="/dashboard" onClick={closeMenu}>My workspace</Link>
          <Link href="/jobs/new" onClick={closeMenu}>Post a job</Link>
          <div className="mobile-navigation-account">
            <Link href="/login" className="btn btn-outline" onClick={closeMenu}>Log in</Link>
            <Link href="/register" className="btn btn-primary" onClick={closeMenu}>Register</Link>
          </div>
        </nav>
      </div>
    </>
  );
}
