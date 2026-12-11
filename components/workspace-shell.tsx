'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BriefcaseBusiness,
  ClipboardList,
  Flag,
  LayoutDashboard,
  Menu,
  Settings,
  ShieldCheck,
  Store,
  Tags,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@prisma/client';
import type { SessionUser } from '@/lib/auth';

type WorkspaceVariant = 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
type WorkspaceUser = Pick<SessionUser, 'id' | 'name' | 'email' | 'role' | 'availableRoles'>;

const roleLabels: Record<UserRole, string> = {
  CUSTOMER: 'Customer',
  PROVIDER: 'Job Provider',
  ADMIN: 'Administrator',
  SUPPORT: 'Support',
  SUPER_ADMIN: 'Super Admin',
};

const navigation: Record<WorkspaceVariant, { title: string; links: { href: string; label: string; icon: LucideIcon }[][] }> = {
  CUSTOMER: {
    title: 'Customer Workspace',
    links: [
      [{ href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
      [
        { href: '/jobs', label: 'Browse jobs', icon: BriefcaseBusiness },
        { href: '/jobs/new', label: 'Post a job', icon: ArrowUpRight },
      ],
      [
        { href: '/offers', label: 'My quotations', icon: ClipboardList },
        { href: '/support/new', label: 'Help & report issue', icon: Flag },
      ],
    ],
  },
  PROVIDER: {
    title: 'Professional Workspace',
    links: [
      [{ href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
      [
        { href: '/jobs', label: 'Available jobs', icon: BriefcaseBusiness },
        { href: '/offers', label: 'My proposals', icon: ClipboardList },
      ],
      [
        { href: '/dashboard#provider-verification', label: 'Profile & verification', icon: ShieldCheck },
        { href: '/support/new', label: 'Help & report issue', icon: Flag },
      ],
    ],
  },
  ADMIN: {
    title: 'Super Admin Control Center',
    links: [
      [{ href: '/admin', label: 'Overview', icon: LayoutDashboard }],
      [
        { href: '/admin/users', label: 'User management', icon: Users },
        { href: '/admin/providers', label: 'Provider verification', icon: ShieldCheck },
        { href: '/admin/categories', label: 'Service categories', icon: Tags },
      ],
      [
        { href: '/admin/marketplace', label: 'Marketplace records', icon: Store },
        { href: '/admin/reports', label: 'Reports & disputes', icon: Flag },
      ],
      [
        { href: '/admin/activity', label: 'Activity logs', icon: ClipboardList },
        { href: '/admin/settings', label: 'Platform settings', icon: Settings },
      ],
    ],
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function responseMessage(value: unknown) {
  return isRecord(value) && typeof value.error === 'string' ? value.error : undefined;
}

export function WorkspaceShell({
  user,
  variant,
  profileCompletion,
  verificationStatus,
  children,
}: {
  user: WorkspaceUser;
  variant: WorkspaceVariant;
  profileCompletion?: number;
  verificationStatus?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [switchError, setSwitchError] = useState('');
  const [switching, setSwitching] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const menu = variant === 'ADMIN' && user.role !== 'SUPER_ADMIN'
    ? { title: 'Administrative access', links: [] }
    : navigation[variant];

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebarRef.current?.querySelector<HTMLElement>('a, button, select')?.focus();

    function handleKeydown(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawerOpen(false);
      if (event.key !== 'Tab') return;
      const focusable = sidebarRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), select:not([disabled])');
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

    window.addEventListener('keydown', handleKeydown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeydown);
      menuButtonRef.current?.focus();
    };
  }, [drawerOpen]);

  async function switchRole(role: UserRole) {
    setSwitchError('');
    setSwitching(true);
    try {
      const response = await fetch('/api/account/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setSwitchError(responseMessage(result) || 'Unable to switch accounts.');
        return;
      }
      if (!isRecord(result) || typeof result.redirectTo !== 'string') {
        setSwitchError('The account switch response was invalid.');
        return;
      }
      setDrawerOpen(false);
      router.replace(result.redirectTo);
      router.refresh();
    } catch {
      setSwitchError('The account switch request could not reach the server.');
    } finally {
      setSwitching(false);
    }
  }

  async function activateCustomerAccount() {
    setSwitchError('');
    setSwitching(true);
    try {
      const response = await fetch('/api/customer/activate', { method: 'POST' });
      const result: unknown = await response.json();
      if (!response.ok) {
        setSwitchError(responseMessage(result) || 'Unable to activate a customer account.');
        return;
      }
      router.replace('/dashboard');
      router.refresh();
    } catch {
      setSwitchError('The account activation request could not reach the server.');
    } finally {
      setSwitching(false);
    }
  }

  function isActive(href: string) {
    const target = href.split('#')[0];
    return target === '/dashboard' ? pathname === target : pathname === target || pathname.startsWith(`${target}/`);
  }

  return (
    <div className={`workspace-shell workspace-shell-${variant.toLowerCase()}`}>
      <button className={`workspace-backdrop${drawerOpen ? ' is-open' : ''}`} type="button" aria-label="Close workspace navigation" onClick={() => setDrawerOpen(false)} />
      <aside className={`workspace-sidebar${drawerOpen ? ' is-open' : ''}`} ref={sidebarRef} aria-label={`${menu.title} navigation`}>
        <Link className="workspace-brand" href="/" aria-label="KAARIGAR home" onClick={() => setDrawerOpen(false)}>
          <Image src="/kaarigar-green-logo.png" alt="KAARIGAR" width={132} height={76} />
        </Link>
        <div className="workspace-current-account">
          <span>Current account</span>
          {user.availableRoles.length > 1 ? (
            <label>
              <span className="visually-hidden">Switch account</span>
              <select value={user.role} disabled={switching} onChange={event => {
                const role = user.availableRoles.find(availableRole => availableRole === event.target.value);
                if (role) void switchRole(role);
              }}>
                {user.availableRoles.map(role => <option value={role} key={role}>{roleLabels[role]}</option>)}
              </select>
            </label>
          ) : <strong>{roleLabels[user.role]}</strong>}
        </div>

        <nav className="workspace-navigation">
          {menu.links.map((group, index) => (
            <section className="workspace-navigation-group" key={group[0].href}>
              {menu.links.length > 1 && <div className="workspace-navigation-heading">{index === 0 ? 'Overview' : index === 1 ? (variant === 'ADMIN' ? 'Management' : variant === 'PROVIDER' ? 'Work' : 'Discover') : index === 2 ? (variant === 'ADMIN' ? 'Operations' : 'Activity') : 'Administration'}</div>}
              {group.map(item => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link className={`workspace-navigation-link${active ? ' is-active' : ''}`} href={item.href} key={item.href} aria-current={active ? 'page' : undefined} onClick={() => setDrawerOpen(false)}>
                    <Icon size={18} aria-hidden />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </section>
          ))}
        </nav>

        <div className="workspace-sidebar-footer">
          {variant === 'PROVIDER' && (
            <div className="workspace-verification">
              <span>Profile completion</span>
              <strong>{profileCompletion ?? 0}%</strong>
              <div role="progressbar" aria-label="Provider profile completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profileCompletion ?? 0}><span style={{ width: `${profileCompletion ?? 0}%` }} /></div>
              <small>Verification: {verificationStatus?.replaceAll('_', ' ').toLowerCase() || 'not submitted'}</small>
            </div>
          )}
          {variant === 'CUSTOMER' && !user.availableRoles.includes('PROVIDER') && (
            <Link className="workspace-conversion-link" href="/provider/onboarding" onClick={() => setDrawerOpen(false)}><Wrench size={17} aria-hidden /> Become a service provider</Link>
          )}
          {variant === 'PROVIDER' && !user.availableRoles.includes('CUSTOMER') && (
            <button className="workspace-conversion-button" type="button" onClick={() => void activateCustomerAccount()} disabled={switching}>
              {switching ? 'Activating…' : 'Activate customer account'}
            </button>
          )}
          {switchError && <p className="workspace-switch-error" role="alert">{switchError}</p>}
          <div className="workspace-user">
            <span className="workspace-user-avatar" aria-hidden>{user.name.slice(0, 1).toUpperCase()}</span>
            <span><strong>{user.name}</strong><small>{user.email}</small></span>
          </div>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <button ref={menuButtonRef} className="workspace-menu-toggle" type="button" aria-label="Open workspace navigation" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}>
            {drawerOpen ? <X size={21} aria-hidden /> : <Menu size={21} aria-hidden />}
          </button>
          <div className="workspace-topbar-title">
            <span>{menu.title}</span>
            <strong>{roleLabels[user.role]}</strong>
          </div>
          <form action="/api/auth/logout" method="post">
            <button className="btn btn-outline workspace-logout" type="submit">Log out</button>
          </form>
        </header>
        {children}
      </div>
    </div>
  );
}
