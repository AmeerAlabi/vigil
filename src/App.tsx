import { useCallback, useEffect, useMemo, useState } from 'react';
import { Authenticator, ThemeProvider, defaultDarkModeOverride } from '@aws-amplify/ui-react';
import { fetchAuthSession } from 'aws-amplify/auth';
import { cache, client, isOpen, sendAlert } from './lib/api';
import type { Alert, Contact, NewAlert, Profile } from './lib/api';
import { getFix } from './lib/geo';
import Home from './Home';
import Feed from './Feed';
import Me, { ProfileForm } from './Me';

const theme = { name: 'vigil', overrides: [defaultDarkModeOverride] };

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeOpacity=".3" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="4.5" fill="var(--red)" />
      </svg>
      vigil
    </span>
  );
}

function AuthHeader() {
  return (
    <div className="auth-header">
      <Logo />
      <p>Your campus has your back.</p>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider theme={theme} colorMode="dark">
      <Authenticator components={{ Header: AuthHeader }}>
        {({ signOut, user }) =>
          user ? (
            <Shell
              userId={user.userId}
              email={user.signInDetails?.loginId ?? ''}
              signOut={() => signOut?.()}
            />
          ) : (
            <></>
          )
        }
      </Authenticator>
    </ThemeProvider>
  );
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

type Tab = 'home' | 'alerts' | 'me';

function Shell({ userId, email, signOut }: { userId: string; email: string; signOut: () => void }) {
  const online = useOnline();
  const [tab, setTab] = useState<Tab>('home');
  // undefined = still loading, null = no profile yet
  const [profile, setProfile] = useState<Profile | null | undefined>(
    () => cache.profile(userId) ?? undefined,
  );
  const [contacts, setContacts] = useState<Contact[]>(() => cache.contacts(userId));
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isSecurity, setIsSecurity] = useState(false);
  const [queued, setQueued] = useState<NewAlert | null>(() => cache.queued(userId));
  const [sending, setSending] = useState(false);

  const saveProfile = useCallback(
    (p: Profile | null) => {
      setProfile(p);
      cache.setProfile(userId, p);
    },
    [userId],
  );

  useEffect(() => {
    client.models.Profile.list()
      .then(({ data }) => saveProfile(data[0] ?? null))
      .catch(() => setProfile((current) => (current === undefined ? null : current)));
    fetchAuthSession()
      .then((session) => {
        const groups = session.tokens?.accessToken.payload['cognito:groups'];
        setIsSecurity(Array.isArray(groups) && groups.includes('SECURITY'));
      })
      .catch(() => {});
  }, [saveProfile]);

  useEffect(() => {
    const contactSub = client.models.TrustedContact.observeQuery().subscribe({
      next: ({ items, isSynced }) => {
        setContacts(items);
        if (isSynced) cache.setContacts(userId, items);
      },
      error: () => {},
    });
    const alertSub = client.models.Alert.observeQuery().subscribe({
      next: ({ items }) =>
        setAlerts([...items].sort((a, b) => (b.raisedAt ?? '').localeCompare(a.raisedAt ?? ''))),
      error: () => {},
    });
    return () => {
      contactSub.unsubscribe();
      alertSub.unsubscribe();
    };
  }, [userId]);

  // An alert raised with no data is sent as soon as the connection returns.
  useEffect(() => {
    if (!online || !queued) return;
    let cancelled = false;
    sendAlert(queued)
      .then(() => {
        if (cancelled) return;
        cache.setQueued(userId, null);
        setQueued(null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [online, queued, userId]);

  const raise = useCallback(async () => {
    if (!profile) return;
    navigator.vibrate?.(200);
    setSending(true);
    const fix = await getFix();
    const alert: NewAlert = {
      studentId: userId,
      studentName: profile.name,
      studentPhone: profile.phone ?? null,
      lat: fix?.lat ?? null,
      lng: fix?.lng ?? null,
      accuracy: fix?.accuracy ?? null,
      status: 'ACTIVE',
      source: 'SOS',
      raisedAt: new Date().toISOString(),
    };
    try {
      await sendAlert(alert);
    } catch {
      cache.setQueued(userId, alert);
      setQueued(alert);
    } finally {
      setSending(false);
    }
  }, [profile, userId]);

  const closeAlert = useCallback(async (alert: Alert, status: 'SAFE' | 'RESOLVED') => {
    // Location is wiped the moment the alert closes.
    await client.models.Alert.update({
      id: alert.id,
      status,
      closedAt: new Date().toISOString(),
      lat: null,
      lng: null,
      accuracy: null,
    });
  }, []);

  const cancelQueued = useCallback(() => {
    cache.setQueued(userId, null);
    setQueued(null);
  }, [userId]);

  const respond = useCallback(
    async (alert: Alert) => {
      if (!profile) return;
      await client.models.Alert.update({
        id: alert.id,
        status: 'RESPONDING',
        responderId: userId,
        responderName: profile.name,
        responderPhone: profile.phone ?? null,
        respondedAt: new Date().toISOString(),
      });
    },
    [profile, userId],
  );

  const myAlert = useMemo(
    () => alerts.find((a) => a.studentId === userId && isOpen(a)) ?? null,
    [alerts, userId],
  );
  const openForOthers = alerts.filter((a) => isOpen(a) && a.studentId !== userId).length;
  const canWatch = Boolean(profile?.isWatcher) || isSecurity;

  if (profile === undefined) {
    return (
      <main className="screen center">
        <Logo />
        <p className="muted">Loading…</p>
      </main>
    );
  }

  if (profile === null) {
    return (
      <main className="screen">
        <header className="top">
          <Logo />
        </header>
        <h1>Set up your profile</h1>
        <p className="muted">Responders see your name. Your number is only shown to someone coming to help.</p>
        <ProfileForm profile={null} email={email} onSaved={saveProfile} />
      </main>
    );
  }

  return (
    <div className="app">
      <header className="top">
        <Logo />
        {!online && <span className="pill amber">No data</span>}
      </header>

      <main className="screen">
        {tab === 'home' && (
          <Home
            contacts={contacts}
            myAlert={myAlert}
            queued={queued}
            sending={sending}
            online={online}
            onRaise={raise}
            onSafe={() => (myAlert ? closeAlert(myAlert, 'SAFE') : undefined)}
            onCancelQueued={cancelQueued}
          />
        )}
        {tab === 'alerts' && (
          <Feed
            alerts={alerts}
            userId={userId}
            canWatch={canWatch}
            isSecurity={isSecurity}
            onRespond={respond}
            onResolve={(a) => closeAlert(a, 'RESOLVED')}
            onBecomeWatcher={() => setTab('me')}
          />
        )}
        {tab === 'me' && (
          <Me
            profile={profile}
            email={email}
            contacts={contacts}
            isSecurity={isSecurity}
            onSaved={saveProfile}
            signOut={signOut}
          />
        )}
      </main>

      <nav className="tabs" aria-label="Main">
        <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>
          SOS
        </button>
        <button className={tab === 'alerts' ? 'on' : ''} onClick={() => setTab('alerts')}>
          Alerts
          {canWatch && openForOthers > 0 && <span className="badge">{openForOthers}</span>}
        </button>
        <button className={tab === 'me' ? 'on' : ''} onClick={() => setTab('me')}>
          Me
        </button>
      </nav>
    </div>
  );
}
