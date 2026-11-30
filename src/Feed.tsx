import { useEffect, useState } from 'react';
import { isOpen } from './lib/api';
import type { Alert } from './lib/api';
import { distanceKm, formatDistance, getFix, mapUrl, timeAgo } from './lib/geo';
import type { Fix } from './lib/geo';

type Props = {
  alerts: Alert[];
  userId: string;
  canWatch: boolean;
  isSecurity: boolean;
  onRespond: (alert: Alert) => Promise<void>;
  onResolve: (alert: Alert) => Promise<void>;
  onBecomeWatcher: () => void;
};

export default function Feed(props: Props) {
  const { alerts, userId, canWatch, isSecurity, onRespond, onResolve, onBecomeWatcher } = props;
  const [here, setHere] = useState<Fix | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!canWatch) return;
    getFix().then(setHere);
    const tick = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(tick);
  }, [canWatch]);

  if (!canWatch) {
    return (
      <section className="stack center-text">
        <h1>Look out for each other</h1>
        <p className="muted">
          Watchers see alerts from students nearby and can go to help or call security. Turn it on in your
          profile.
        </p>
        <button className="btn primary" onClick={onBecomeWatcher}>
          Become a watcher
        </button>
      </section>
    );
  }

  const open = alerts.filter(isOpen);
  const closed = alerts.filter((a) => !isOpen(a)).slice(0, 10);

  return (
    <section className="stack">
      <h1>Alerts</h1>
      {open.length === 0 && <p className="muted">No active alerts. All quiet.</p>}
      {open.map((a) => (
        <AlertCard
          key={a.id}
          alert={a}
          mine={a.studentId === userId}
          iAmResponder={a.responderId === userId}
          isSecurity={isSecurity}
          here={here}
          now={now}
          onRespond={onRespond}
          onResolve={onResolve}
        />
      ))}
      {closed.length > 0 && <h3 className="section-title">Recently closed</h3>}
      {closed.map((a) => (
        <div className="card closed" key={a.id}>
          <div className="card-head">
            <strong>{a.studentName}</strong>
            <span className="pill">{a.status === 'SAFE' ? 'Safe' : 'Resolved'}</span>
          </div>
          <p className="muted small">Closed {timeAgo(a.closedAt, now)}</p>
        </div>
      ))}
    </section>
  );
}

type CardProps = {
  alert: Alert;
  mine: boolean;
  iAmResponder: boolean;
  isSecurity: boolean;
  here: Fix | null;
  now: number;
  onRespond: (alert: Alert) => Promise<void>;
  onResolve: (alert: Alert) => Promise<void>;
};

function AlertCard({ alert, mine, iAmResponder, isSecurity, here, now, onRespond, onResolve }: CardProps) {
  const [busy, setBusy] = useState(false);
  const hasLocation = alert.lat != null && alert.lng != null;
  const responding = alert.status === 'RESPONDING';
  // The student's number is only shown to the person who said they are coming, and to security.
  const canCall = Boolean(alert.studentPhone) && !mine && (iAmResponder || isSecurity);

  const run = async (action: (a: Alert) => Promise<void>) => {
    setBusy(true);
    try {
      await action(alert);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`card ${responding ? 'responding' : 'active'}`}>
      <div className="card-head">
        <strong>
          {alert.studentName}
          {mine && ' (you)'}
        </strong>
        <span className={`pill ${responding ? 'green' : 'red'}`}>{responding ? 'Responding' : 'Needs help'}</span>
      </div>
      <p className="muted small">
        {timeAgo(alert.raisedAt, now)}
        {hasLocation && here && ` · ${formatDistance(distanceKm(here, { lat: alert.lat!, lng: alert.lng! }))}`}
        {hasLocation && alert.accuracy != null && ` · accurate to ${Math.round(alert.accuracy)} m`}
      </p>
      {responding && (
        <p className="small">{iAmResponder ? 'You are responding.' : `${alert.responderName ?? 'Someone'} is responding.`}</p>
      )}
      {!hasLocation && <p className="note">No location shared. Call to find them.</p>}
      <div className="row">
        {hasLocation && (
          <a className="btn ghost" href={mapUrl(alert.lat!, alert.lng!)} target="_blank" rel="noreferrer">
            Open map
          </a>
        )}
        {canCall && (
          <a className="btn green" href={`tel:${alert.studentPhone}`}>
            Call
          </a>
        )}
        {!mine && !responding && (
          <button className="btn primary" disabled={busy} onClick={() => run(onRespond)}>
            I'm responding
          </button>
        )}
        {isSecurity && (
          <button className="btn ghost" disabled={busy} onClick={() => run(onResolve)}>
            Mark resolved
          </button>
        )}
      </div>
    </article>
  );
}
