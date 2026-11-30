import { useState } from 'react';
import type { FormEvent } from 'react';
import { client, subscribeEmail } from './lib/api';
import type { Contact, Profile } from './lib/api';
import { Icon } from './icons';
import { Avatar } from './Layout';

const MAX_CONTACTS = 3;

type FormProps = {
  profile: Profile | null;
  email: string;
  onSaved: (p: Profile) => void;
};

export function ProfileForm({ profile, email, onSaved }: FormProps) {
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [isWatcher, setIsWatcher] = useState(profile?.isWatcher ?? true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const fields = { name: name.trim(), phone: phone.trim() || null, isWatcher };
      const { data, errors } = profile
        ? await client.models.Profile.update({ id: profile.id, ...fields })
        : await client.models.Profile.create(fields);
      if (!data || errors?.length) throw new Error(errors?.[0]?.message ?? 'Could not save');
      if (isWatcher && !profile?.isWatcher && email) subscribeEmail(email, 'WATCHER');
      onSaved(data);
      setMessage({ ok: true, text: 'Saved.' });
    } catch {
      setMessage({ ok: false, text: 'Could not save. Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="stack" onSubmit={submit}>
      <label>
        Full name
        <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
      </label>
      <label>
        Phone number
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          type="tel"
          inputMode="tel"
          placeholder="0801 234 5678"
          autoComplete="tel"
        />
      </label>
      <label className="switch-row">
        <span>
          <strong>Be a watcher</strong>
          <small>See alerts from students nearby and get them by email.</small>
        </span>
        <input
          className="switch"
          type="checkbox"
          role="switch"
          checked={isWatcher}
          onChange={(e) => setIsWatcher(e.target.checked)}
        />
      </label>
      <button className="btn primary block" disabled={busy || !name.trim()}>
        {busy ? 'Saving…' : profile ? 'Save changes' : 'Continue'}
      </button>
      {message && (
        <p className={`line ${message.ok ? 'ok' : 'warn'}`} role="status">
          <Icon name={message.ok ? 'check' : 'alert'} size={16} />
          {message.text}
        </p>
      )}
    </form>
  );
}

type Props = {
  profile: Profile;
  email: string;
  contacts: Contact[];
  isSecurity: boolean;
  onSaved: (p: Profile) => void;
  signOut: () => void;
};

export default function Me({ profile, email, contacts, isSecurity, onSaved, signOut }: Props) {
  const [adding, setAdding] = useState(false);

  return (
    <section className="stack">
      <div className="card person hero">
        <Avatar name={profile.name} size="lg" />
        <div className="person-text">
          <strong>{profile.name}</strong>
          <small>{email}</small>
          <span className="tags">
            {profile.isWatcher && <span className="pill green">Watcher</span>}
            {isSecurity && <span className="pill">Security</span>}
          </span>
        </div>
      </div>

      <h2>Your details</h2>
      <div className="card">
        <ProfileForm profile={profile} email={email} onSaved={onSaved} />
      </div>

      <div className="page-head">
        <h2>Trusted contacts</h2>
        <span className="chip">
          {contacts.length} of {MAX_CONTACTS}
        </span>
      </div>
      <p className="muted small">
        People who are told when you raise an alert. A contact with an email gets a one-time confirmation
        message from AWS and must accept it to receive alerts.
      </p>

      {contacts.map((c) => (
        <div className="card person" key={c.id}>
          <Avatar name={c.name} />
          <div className="person-text">
            <strong>{c.name}</strong>
            <small>{[c.phone, c.email].filter(Boolean).join(' · ')}</small>
          </div>
          <button
            className="icon-btn"
            aria-label={`Remove ${c.name}`}
            onClick={() => client.models.TrustedContact.delete({ id: c.id })}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
      ))}

      {contacts.length < MAX_CONTACTS &&
        (adding ? (
          <ContactForm onDone={() => setAdding(false)} />
        ) : (
          <button className="btn ghost block" onClick={() => setAdding(true)}>
            <Icon name="plus" />
            Add a contact
          </button>
        ))}

      <p className="tip">
        <Icon name="shield" size={18} />
        <span>Open your browser menu and choose "Add to home screen" so Vigil is one tap away.</span>
      </p>

      <button className="btn link" onClick={signOut}>
        <Icon name="logout" size={18} />
        Sign out
      </button>
    </section>
  );
}

function ContactForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { errors } = await client.models.TrustedContact.create({
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
      });
      if (errors?.length) throw new Error(errors[0].message);
      if (email.trim()) subscribeEmail(email.trim(), 'CONTACT');
      onDone();
    } catch {
      setError('Could not add. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="stack card" onSubmit={submit}>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
      </label>
      <label>
        Phone number
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" />
      </label>
      <label>
        Email (optional)
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
      </label>
      <div className="actions">
        <button type="button" className="btn ghost" onClick={onDone}>
          Cancel
        </button>
        <button className="btn primary grow" disabled={busy || !name.trim() || (!phone.trim() && !email.trim())}>
          {busy ? 'Adding…' : 'Add contact'}
        </button>
      </div>
      {error && (
        <p className="line warn">
          <Icon name="alert" size={16} />
          {error}
        </p>
      )}
    </form>
  );
}
