// Development-only screen gallery. Open /?preview=home (or active, responding, queued,
// feed, feed-empty, join, me) while running `npm run dev` to see a screen with sample data.
// It is never loaded in the production build.
import { useState } from 'react';
import type { Alert, Contact, NewAlert, Profile } from './lib/api';
import { Layout } from './Layout';
import type { Tab } from './Layout';
import Home from './Home';
import Feed from './Feed';
import Me from './Me';

const minutesAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

const profile = { id: 'p1', name: 'Ameer Alabi', phone: '08012345678', isWatcher: true } as unknown as Profile;

const contacts = [
  { id: 'c1', name: 'Tunde Bello', phone: '08098765432', email: 'tunde@example.com' },
  { id: 'c2', name: 'Halima Yusuf', phone: '08033334444', email: null },
] as unknown as Contact[];

const alert = (over: Record<string, unknown>) =>
  ({
    id: 'a1',
    studentId: 'me',
    studentName: 'Ameer Alabi',
    studentPhone: '08012345678',
    lat: 8.4799,
    lng: 4.5418,
    accuracy: 18,
    status: 'ACTIVE',
    source: 'SOS',
    raisedAt: minutesAgo(1),
    ...over,
  }) as unknown as Alert;

const feed = [
  alert({ id: 'f1', studentId: 'u2', studentName: 'Zainab Okoro', raisedAt: minutesAgo(2) }),
  alert({
    id: 'f2',
    studentId: 'u3',
    studentName: 'David Adeyemi',
    status: 'RESPONDING',
    responderId: 'me',
    responderName: 'Ameer Alabi',
    raisedAt: minutesAgo(9),
    lat: null,
    lng: null,
  }),
  alert({ id: 'f3', studentId: 'u4', studentName: 'Chidi Eze', status: 'SAFE', closedAt: minutesAgo(40), lat: null }),
];

const queued: NewAlert = {
  studentId: 'me',
  studentName: 'Ameer Alabi',
  studentPhone: '08012345678',
  lat: 8.4799,
  lng: 4.5418,
  accuracy: 20,
  status: 'ACTIVE',
  source: 'SOS',
  raisedAt: minutesAgo(0),
};

const noop = () => {};
const later = async () => {};

export default function Preview({ view }: { view: string }) {
  const startTab: Tab = view.startsWith('feed') || view === 'join' ? 'alerts' : view === 'me' ? 'me' : 'home';
  const [tab, setTab] = useState<Tab>(startTab);
  const offline = view === 'queued' || view === 'offline';

  const home = (
    <Home
      firstName="Ameer"
      isWatcher
      contacts={view === 'home-empty' ? [] : contacts}
      myAlert={
        view === 'active'
          ? alert({})
          : view === 'responding'
            ? alert({ status: 'RESPONDING', responderName: 'Tunde Bello', responderPhone: '08098765432' })
            : null
      }
      queued={view === 'queued' ? queued : null}
      sending={view === 'sending'}
      online={!offline}
      onRaise={noop}
      onSafe={noop}
      onCancelQueued={noop}
      onAddContacts={noop}
      startCountdown={view === 'countdown'}
    />
  );

  return (
    <Layout online={!offline} tab={tab} onTab={setTab} badge={2}>
      {tab === 'home' && home}
      {tab === 'alerts' && (
        <Feed
          alerts={view === 'feed-empty' ? [] : feed}
          userId="me"
          canWatch={view !== 'join'}
          isSecurity={false}
          onRespond={later}
          onResolve={later}
          onBecomeWatcher={noop}
        />
      )}
      {tab === 'me' && (
        <Me
          profile={profile}
          email="ameer@example.com"
          contacts={contacts}
          isSecurity={false}
          onSaved={noop}
          signOut={noop}
        />
      )}
    </Layout>
  );
}
