import { useState } from 'react';
import type { FormEvent } from 'react';
import { client, subscribeEmail } from './lib/api';
import type { Contact, Profile } from './lib/api';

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
  const [message, setMessage] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const fields = { name: name.trim(), phone: phone.trim() || null, isWatcher };
      const { data, errors } = profile
        ? await client.models.Profile.update({ id: profile.id, ...fields })
        : await client.models.Profile.create(fields);
      if (!data || errors?.length) throw new Error(errors?.[0]?.message ?? 'Could not save');
      if (isWatcher && !profile?.isWatcher && email) subscribeEmail(email, 'WATCHER');
      onSaved(data);
      setMessage('Saved.');
    } catch {
      setMessage('Could not save. Check your connection and try again.');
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
      <label className="check">
        <input type="checkbox" checked={isWatcher} onChange={(e) => setIsWatcher(e.target.checked)} />
        <span>
          <strong>Be a watcher</strong>
          <small>See alerts from students nearby and get them by email.</small>
        </span>
      </label>
      <button className="btn primary" disabled={busy || !name.trim()}>
        {busy ? 'Saving…' : profile ? 'Save' : 'Continue'}
      </button>
      {message && <p className="muted small">{message}</p>}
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
  return (
    <section className="stack">
      <h1>Me</h1>
      <p className="muted small">
        {email}
        {isSecurity && ' · Security'}
      </p>
      <ProfileForm profile={profile} email={email} onSaved={onSaved} />

      <h2>Trusted contacts</h2>
      <p className="muted small">
        Up to {MAX_CONTACTS} people who are told when you raise an alert. Anyone with an email gets a one-time
        confirmation message from AWS and must accept it to receive alerts.
      </p>
      {contacts.map((c) => (
        <div className="card" key={c.id}>
          <div className="card-head">
            <strong>{c.name}</strong>
            <button className="btn link" onClick={() => client.models.TrustedContact.delete({ id: c.id })}>
              Remove
            </button>
          </div>
          <p className="muted small">{[c.phone, c.email].filter(Boolean).join(' · ')}</p>
        </div>
      ))}
      {contacts.length < MAX_CONTACTS && <ContactForm />}

      <button className="btn ghost" onClick={signOut}>
        Sign out
      </button>
      <p className="muted small center-text">
        Tip: open your browser menu and choose "Add to home screen" so Vigil is one tap away.
      </p>
    </section>
  );
}

function ContactForm() {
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
      setName('');
      setPhone('');
      setEmail('');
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
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label>
        Phone number
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" />
      </label>
      <label>
        Email
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
      </label>
      <button className="btn ghost" disabled={busy || !name.trim() || (!phone.trim() && !email.trim())}>
        {busy ? 'Adding…' : 'Add contact'}
      </button>
      {error && <p className="note">{error}</p>}
    </form>
  );
}
