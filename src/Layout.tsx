import type { ReactNode } from 'react';
import { Icon } from './icons';

export type Tab = 'home' | 'alerts' | 'me';

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="1.500" />
        <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.500" />
        <circle cx="16" cy="16" r="4.500" fill="var(--red)" />
      </svg>
      vigil
    </span>
  );
}

export function initials(name: string | null | undefined) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function Avatar({ name, size = 'md' }: { name: string | null | undefined; size?: 'md' | 'lg' }) {
  return (
    <span className={`avatar ${size}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

type Props = {
  online: boolean;
  tab: Tab;
  onTab: (tab: Tab) => void;
  badge: number;
  children: ReactNode;
};

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'SOS', icon: 'shield' },
  { id: 'alerts', label: 'Alerts', icon: 'bell' },
  { id: 'me', label: 'Me', icon: 'user' },
];

export function Layout({ online, tab, onTab, badge, children }: Props) {
  return (
    <div className="app">
      <header className="top">
        <Logo />
        {online ? (
          <span className="chip">
            <span className="dot green" />
            Connected
          </span>
        ) : (
          <span className="chip amber">
            <Icon name="offline" size={16} />
            No data
          </span>
        )}
      </header>

      <main className="screen" key={tab}>
        {children}
      </main>

      <nav className="tabs" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'on' : ''}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => onTab(t.id)}
          >
            <span className="tab-icon">
              <Icon name={t.icon} size={22} />
              {t.id === 'alerts' && badge > 0 && <span className="badge">{badge}</span>}
            </span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
