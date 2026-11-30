import { useEffect, useState } from 'react';
import { isOpen } from './lib/api';
import type { Alert } from './lib/api';
import { distanceKm, formatDistance, getFix, mapUrl, timeAgo } from './lib/geo';
import type { Fix } from './lib/geo';
import { Icon } from './icons';
import { Avatar } from './Layout';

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
      <section className="empty">
        <span className="status-orb quiet">
          <Icon name="eye" size={36} />
        </span>
        <h1>Look out for each other</h1>
        <p className="muted">
          Watchers see alerts from students nearby and can go to help or call security.
        </p>
        <button className="btn primary block" onClick={onBecomeWatcher}>
          Become a watcher
        </button>
      </section>
    );
  }

  const open = alerts.filter(isOpen);
  const closed = alerts.filter((a) => !isOpen(a)).slice(0, 10);

  return (
    <section className="stack">
      <div className="page-head">
        <h1>Alerts</h1>
        <span className={`chip ${open.length > 0 ? 'red' : ''}`}>
          {open.length > 0 ? `${open.length} active` : 'All quiet'}
        </span>
      </div>

      {open.length === 0 && (
        <div className="empty inline">
          <span className="status-orb quiet">
            <Icon name="shield" size={32} />
          </span>
          <h3>No one needs help right now</h3>
          <p className="muted small">An alert appears here the moment a student raises one.</p>
        </div>
      )}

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
        <div className="card closed person" key={a.id}>
          <Avatar name={a.studentName} />
          <div className="person-text">
            <strong>{a.studentName}</strong>
            <small>Closed {timeAgo(a.closedAt, now)}</small>
          </div>
          <span className="pill">{a.status === 'SAFE' ? 'Safe' : 'Resolved'}</span>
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

  const meta = [
    timeAgo(alert.raisedAt, now),
    hasLocation && here ? formatDistance(distanceKm(here, { lat: alert.lat!, lng: alert.lng! })) : null,
  ].filter(Boolean);

  return (
    <article className={`card alert ${responding ? 'responding' : 'active'}`}>
      <div className="person">
        <Avatar name={alert.studentName} />
        <div className="person-text">
          <strong>
            {alert.studentName}
            {mine && ' (you)'}
          </strong>
          <small>{meta.join(' · ')}</small>
        </div>
        <span className={`pill ${responding ? 'green' : 'red'}`}>
          <span className="dot" />
          {responding ? 'Responding' : 'Needs help'}
        </span>
      </div>

      {responding && (
        <p className="line">
          <Icon name="check" size={16} />
          {iAmResponder ? 'You are responding.' : `${alert.responderName ?? 'Someone'} is responding.`}
        </p>
      )}
      {hasLocation ? (
        alert.accuracy != null && (
          <p className="line muted">
            <Icon name="pin" size={16} />
            Location accurate to about {Math.round(alert.accuracy)} m
          </p>
        )
      ) : (
        <p className="line warn">
          <Icon name="alert" size={16} />
          No location shared. Call to find them.
        </p>
      )}

      <div className="actions">
        {hasLocation && (
          <a className="btn ghost" href={mapUrl(alert.lat!, alert.lng!)} target="_blank" rel="noreferrer">
            <Icon name="pin" />
            Map
          </a>
        )}
        {canCall && (
          <a className="btn green" href={`tel:${alert.studentPhone}`}>
            <Icon name="phone" />
            Call
          </a>
        )}
        {!mine && !responding && (
          <button className="btn primary grow" disabled={busy} onClick={() => run(onRespond)}>
            {busy ? 'Sending…' : "I'm responding"}
          </button>
        )}
        {isSecurity && (
          <button className="btn ghost" disabled={busy} onClick={() => run(onResolve)}>
            <Icon name="check" />
            Resolve
          </button>
        )}
      </div>
    </article>
  );
}
