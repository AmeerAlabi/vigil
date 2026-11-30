import {
  ArrowRight,
  Bell,
  Check,
  Clock,
  Eye,
  LogOut,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Shield,
  TriangleAlert,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// One icon set (lucide), one stroke weight, used everywhere through <Icon name="…" />.
const icons: Record<string, LucideIcon> = {
  shield: Shield,
  bell: Bell,
  user: User,
  users: Users,
  phone: Phone,
  pin: MapPin,
  message: MessageSquare,
  check: Check,
  offline: WifiOff,
  plus: Plus,
  x: X,
  logout: LogOut,
  clock: Clock,
  eye: Eye,
  alert: TriangleAlert,
  arrow: ArrowRight,
};

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const Glyph = icons[name];
  return Glyph ? <Glyph className="icon" size={size} strokeWidth={1.5} aria-hidden="true" /> : null;
}
