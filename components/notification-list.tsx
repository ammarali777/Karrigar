'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type Notification = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export function NotificationList() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setError('');
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load notifications.');
      setNotifications(result.notifications);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function markRead(notification: Notification) {
    if (notification.readAt) return;
    try {
      const response = await fetch(`/api/notifications/${notification.id}`, { method: 'PATCH' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to mark notification as read.');
      setNotifications(current => current.map(item => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to mark notification as read.');
    }
  }

  return (
    <section className="notification-section">
      <div className="eyebrow">Updates</div>
      <h2>Notifications</h2>
      {error && <p role="alert" className="notification-error">{error}</p>}
      {loading && <p className="muted" role="status">Loading notifications…</p>}
      {!loading && !error && notifications.length === 0 && <p className="muted">Important updates about jobs and bookings will appear here.</p>}
      <div className="notification-list">
        {notifications.map(notification => {
          const safeHref = notification.href?.startsWith('/') && !notification.href.startsWith('//') ? notification.href : null;
          const content = <><strong>{notification.title}</strong><span>{notification.body}</span><small>{new Date(notification.createdAt).toLocaleString()}</small></>;
          return (
            <article className={`notification-item${notification.readAt ? '' : ' unread'}`} key={notification.id}>
              {safeHref
                ? <Link href={safeHref} onClick={() => void markRead(notification)}>{content}</Link>
                : <button type="button" onClick={() => void markRead(notification)}>{content}</button>}
              {!notification.readAt && <span className="unread-dot" aria-label="Unread" />}
            </article>
          );
        })}
      </div>
      <style>{`
        .notification-section{margin-top:42px}
        .notification-section h2{color:var(--navy);margin:7px 0 16px}
        .notification-list{display:grid;gap:8px}
        .notification-item{position:relative;border:1px solid var(--line);border-radius:10px;background:#fff}
        .notification-item.unread{border-color:#b9e8e1;background:#f7fcfb}
        .notification-item a,.notification-item button{display:grid;gap:5px;width:100%;padding:14px 36px 14px 16px;color:inherit;text-align:left;background:none;border:0;text-decoration:none}
        .notification-item strong{color:var(--navy);font-size:14px}
        .notification-item span{color:var(--slate);font-size:13px;line-height:1.45}
        .notification-item small{color:var(--slate);font-size:11px}
        .unread-dot{position:absolute;right:14px;top:17px;width:9px;height:9px;border-radius:50%;background:var(--teal)}
        .notification-error{color:#7a1d2b}
      `}</style>
    </section>
  );
}
