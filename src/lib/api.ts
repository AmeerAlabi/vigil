import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

export const client = generateClient<Schema>();

export type Profile = Schema['Profile']['type'];
export type Contact = Schema['TrustedContact']['type'];
export type Alert = Schema['Alert']['type'];

export type NewAlert = {
  studentId: string;
  studentName: string;
  studentPhone: string | null;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  status: 'ACTIVE';
  source: 'SOS';
  raisedAt: string;
};

export const isOpen = (a: Alert) => a.status === 'ACTIVE' || a.status === 'RESPONDING';

/** Campus security line for the Call button. Set VITE_SECURITY_PHONE at build time. */
export const SECURITY_PHONE: string = import.meta.env.VITE_SECURITY_PHONE ?? '';

// Small local cache so the app still knows who you are, and who to text, with no data.
function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked in private windows. The app works without it.
  }
}

export const cache = {
  profile: (userId: string) => read<Profile>(`vigil.profile.${userId}`),
  setProfile: (userId: string, p: Profile | null) => write(`vigil.profile.${userId}`, p),
  contacts: (userId: string) => read<Contact[]>(`vigil.contacts.${userId}`) ?? [],
  setContacts: (userId: string, c: Contact[]) => write(`vigil.contacts.${userId}`, c),
  queued: (userId: string) => read<NewAlert>(`vigil.queue.${userId}`),
  setQueued: (userId: string, a: NewAlert | null) => write(`vigil.queue.${userId}`, a),
};

/** Sends an alert to the cloud. Throws if there is no connection or it takes too long. */
export async function sendAlert(alert: NewAlert) {
  if (!navigator.onLine) throw new Error('offline');
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('timeout')), 10000),
  );
  const { errors } = await Promise.race([client.models.Alert.create(alert), timeout]);
  if (errors?.length) throw new Error(errors[0].message);
}

/** Asks AWS to email this address when alerts are raised. The owner must confirm once by email. */
export function subscribeEmail(email: string, kind: 'WATCHER' | 'CONTACT') {
  client.mutations.subscribeEmail({ email, kind }).catch(() => {});
}
