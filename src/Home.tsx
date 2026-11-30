import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { SECURITY_PHONE } from './lib/api';
import type { Alert, Contact, NewAlert } from './lib/api';
import { mapUrl, smsUrl, timeAgo } from './lib/geo';
import { Icon } from './icons';

const HOLD_MS = 2000;

type Props = {
  firstName: string;
  isWatcher: boolean;
  contacts: Contact[];
  myAlert: Alert | null;
  queued: NewAlert | null;
  sending: boolean;
  online: boolean;
  onRaise: () => void;
  onSafe: () => void;
  onCancelQueued: () => void;
  onAddContacts: () => void;
};

function smsBody(lat: number | null | undefined, lng: number | null | undefined) {
  const where = lat != null && lng != null ? ` My location: ${mapUrl(lat, lng)}` : '';
  return `I need help. This is an emergency alert from Vigil.${where}`;
}

function Step({ state, children }: { state: 'done' | 'wait' | 'warn'; children: ReactNode }) {
  return (
    <li className={`step ${state}`}>
      <span className="step-mark">
        {state === 'done' && <Icon name="check" size={14} />}
        {state === 'warn' && <Icon name="alert" size={14} />}
      </span>
      <span>{children}</span>
    </li>
  );
}

export default function Home(props: Props) {
  const { firstName, isWatcher, contacts, myAlert, queued, sending, online } = props;
  const { onRaise, onSafe, onCancelQueued, onAddContacts } = props;
  const phones = contacts.map((c) => c.phone).filter((p): p is string => Boolean(p));
  const firstContact = contacts.find((c) => c.phone);

  const calls =
    SECURITY_PHONE || firstContact ? (
      <div className="tiles">
        {SECURITY_PHONE && (
          <a className="tile" href={`tel:${SECURITY_PHONE}`}>
            <span className="tile-icon">
              <Icon name="shield" />
            </span>
            <span className="tile-text">
              <strong>Security</strong>
              <small>Call campus security</small>
            </span>
          </a>
        )}
        {firstContact && (
          <a className="tile" href={`tel:${firstContact.phone}`}>
            <span className="tile-icon">
              <Icon name="phone" />
            </span>
            <span className="tile-text">
              <strong>{firstContact.name.split(' ')[0]}</strong>
              <small>Call trusted contact</small>
            </span>
          </a>
        )}
      </div>
    ) : null;

  if (queued) {
    return (
      <section className="status-screen">
        <span className="status-orb amber">
          <Icon name="offline" size={36} />
        </span>
        <h1>Alert saved</h1>
        <p className="muted">It will send by itself the moment you have data. Don't wait. Text or call now.</p>
        <ul className="steps">
          <Step state="done">Alert saved on this phone</Step>
          <Step state={queued.lat != null ? 'done' : 'warn'}>
            {queued.lat != null ? 'Location captured' : 'No location captured'}
          </Step>
          <Step state="wait">Waiting for network</Step>
        </ul>
        {phones.length > 0 ? (
          <a className="btn amber block" href={smsUrl(phones, smsBody(queued.lat, queued.lng))}>
            <Icon name="message" />
            Send by SMS
          </a>
        ) : (
          <button className="nudge" onClick={onAddContacts}>
            <Icon name="users" />
            <span>Add trusted contacts to send by SMS</span>
            <Icon name="arrow" size={18} />
          </button>
        )}
        {calls}
        <button className="btn link" onClick={onCancelQueued}>
          Cancel alert
        </button>
      </section>
    );
  }

  if (myAlert) {
    const responding = myAlert.status === 'RESPONDING';
    const responder = myAlert.responderName?.split(' ')[0] ?? 'Someone';
    const hasLocation = myAlert.lat != null;
    return (
      <section className="status-screen">
        <span className={`status-orb ${responding ? 'green' : 'red pulse'}`}>
          <Icon name={responding ? 'check' : 'bell'} size={36} />
        </span>
        <h1>{responding ? `${responder} is on the way.` : 'Alert sent.'}</h1>
        <p className="muted">
          {responding
            ? 'Stay where people can see you if you can.'
            : 'Watchers and security can see you. Stay on this screen.'}
        </p>
        <ul className="steps">
          <Step state="done">Alert sent {timeAgo(myAlert.raisedAt)}</Step>
          <Step state={hasLocation ? 'done' : 'warn'}>
            {hasLocation ? 'Location shared' : 'No location shared. Call or text so people can find you.'}
          </Step>
          <Step state={responding ? 'done' : 'wait'}>
            {responding ? `${myAlert.responderName ?? 'Someone'} is responding` : 'Waiting for a responder'}
          </Step>
        </ul>
        {responding && myAlert.responderPhone && (
          <a className="btn green block" href={`tel:${myAlert.responderPhone}`}>
            <Icon name="phone" />
            Call {responder}
          </a>
        )}
        {calls}
        {phones.length > 0 && (
          <a className="btn ghost block" href={smsUrl(phones, smsBody(myAlert.lat, myAlert.lng))}>
            <Icon name="message" />
            Text my contacts
          </a>
        )}
        <button className="btn safe block" onClick={onSafe}>
          <Icon name="check" />
          I'm safe
        </button>
      </section>
    );
  }

  return (
    <section className="home">
      <div className="home-head">
        <p className="eyebrow">Hi {firstName}</p>
        <h1>{online ? 'Need help? Hold the button.' : "You're offline. SOS still works."}</h1>
      </div>

      <HoldButton busy={sending} onFire={onRaise} />

      <p className="hint">
        {sending
          ? 'Getting your location…'
          : online
            ? 'Your location goes to watchers, security and your contacts.'
            : 'Your alert is saved, and you can send it by SMS.'}
      </p>

      {calls}

      {contacts.length === 0 ? (
        <button className="nudge" onClick={onAddContacts}>
          <Icon name="users" />
          <span>Add trusted contacts so they are alerted too</span>
          <Icon name="arrow" size={18} />
        </button>
      ) : (
        <div className="strip">
          <span>
            <Icon name="users" size={16} />
            {contacts.length} trusted {contacts.length === 1 ? 'contact' : 'contacts'}
          </span>
          <span>
            <Icon name="eye" size={16} />
            Watcher {isWatcher ? 'on' : 'off'}
          </span>
        </div>
      )}
    </section>
  );
}

function HoldButton({ busy, onFire }: { busy: boolean; onFire: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const start = () => {
    if (busy || timer.current !== undefined) return;
    navigator.vibrate?.(30);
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
    <div className={`sos-wrap ${holding ? 'holding' : ''} ${busy ? 'busy' : ''}`}>
      <button
        className="sos"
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
        <span className="sos-label">{busy ? 'Sending' : 'SOS'}</span>
        <span className="sos-hint">{busy ? 'One moment' : holding ? 'Keep holding' : 'Hold for 2 seconds'}</span>
      </button>
    </div>
  );
}
