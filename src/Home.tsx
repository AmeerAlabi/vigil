import { useRef, useState } from 'react';
import { SECURITY_PHONE } from './lib/api';
import type { Alert, Contact, NewAlert } from './lib/api';
import { mapUrl, smsUrl, timeAgo } from './lib/geo';

const HOLD_MS = 2000;

type Props = {
  contacts: Contact[];
  myAlert: Alert | null;
  queued: NewAlert | null;
  sending: boolean;
  online: boolean;
  onRaise: () => void;
  onSafe: () => void;
  onCancelQueued: () => void;
};

function smsBody(lat: number | null | undefined, lng: number | null | undefined) {
  const where = lat != null && lng != null ? ` My location: ${mapUrl(lat, lng)}` : '';
  return `I need help. This is an emergency alert from Vigil.${where}`;
}

export default function Home(props: Props) {
  const { contacts, myAlert, queued, sending, online, onRaise, onSafe, onCancelQueued } = props;
  const phones = contacts.map((c) => c.phone).filter((p): p is string => Boolean(p));
  const firstContact = contacts.find((c) => c.phone);

  const quickCalls = (
    <div className="row">
      {SECURITY_PHONE && (
        <a className="btn ghost" href={`tel:${SECURITY_PHONE}`}>
          Call security
        </a>
      )}
      {firstContact && (
        <a className="btn ghost" href={`tel:${firstContact.phone}`}>
          Call {firstContact.name.split(' ')[0]}
        </a>
      )}
    </div>
  );

  if (queued) {
    return (
      <section className="stack center-text">
        <span className="pill amber">Waiting for network</span>
        <h1>Alert saved</h1>
        <p className="muted">It will send by itself the moment you have data. Don't wait. Text or call now.</p>
        {phones.length > 0 ? (
          <a className="btn amber" href={smsUrl(phones, smsBody(queued.lat, queued.lng))}>
            Send by SMS
          </a>
        ) : (
          <p className="muted">Add trusted contacts in Me to send by SMS.</p>
        )}
        {quickCalls}
        <button className="btn link" onClick={onCancelQueued}>
          Cancel alert
        </button>
      </section>
    );
  }

  if (myAlert) {
    const responding = myAlert.status === 'RESPONDING';
    return (
      <section className="stack center-text">
        <span className={`pill ${responding ? 'green' : 'red'}`}>
          {responding ? 'Help is coming' : 'Alert active'}
        </span>
        <h1>{responding ? `${myAlert.responderName ?? 'Someone'} is on the way.` : 'Alert sent.'}</h1>
        <p className="muted">
          {responding
            ? 'Stay where people can see you if you can.'
            : `Watchers and security can see your location. Sent ${timeAgo(myAlert.raisedAt)}.`}
        </p>
        {myAlert.lat == null && (
          <p className="note">Your phone did not share a location. Call or text so people can find you.</p>
        )}
        {responding && myAlert.responderPhone && (
          <a className="btn green" href={`tel:${myAlert.responderPhone}`}>
            Call {myAlert.responderName?.split(' ')[0] ?? 'responder'}
          </a>
        )}
        {quickCalls}
        {phones.length > 0 && (
          <a className="btn ghost" href={smsUrl(phones, smsBody(myAlert.lat, myAlert.lng))}>
            Text my contacts
          </a>
        )}
        <button className="btn safe" onClick={onSafe}>
          I'm safe
        </button>
      </section>
    );
  }

  return (
    <section className="stack center-text">
      <HoldButton busy={sending} onFire={onRaise} />
      <p className="muted">
        {sending
          ? 'Getting your location…'
          : online
            ? 'Hold for 2 seconds to alert watchers, security and your contacts.'
            : 'No data. Your alert will be saved and you can send it by SMS.'}
      </p>
      {quickCalls}
      {contacts.length === 0 && <p className="note">Add trusted contacts in Me so they are alerted too.</p>}
    </section>
  );
}

function HoldButton({ busy, onFire }: { busy: boolean; onFire: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const start = () => {
    if (busy || timer.current !== undefined) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      onFire();
    }, HOLD_MS);
  };

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  };

  return (
    <button
      className={`sos ${holding ? 'holding' : ''} ${busy ? 'busy' : ''}`}
      aria-label="Hold for two seconds to send an emergency alert"
      disabled={busy}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start();
      }}
      onKeyUp={stop}
    >
      <svg className="ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="47" />
      </svg>
      <span className="sos-label">{busy ? '…' : 'SOS'}</span>
      <span className="sos-hint">{holding ? 'Keep holding' : 'Hold'}</span>
    </button>
  );
}
