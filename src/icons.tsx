import type { ReactNode } from 'react';

const paths: Record<string, ReactNode> = {
  shield: <path d="M12 3l7 3v5.2c0 4.5-2.9 8.2-7 9.8-4.1-1.6-7-5.3-7-9.8V6l7-3z" />,
  bell: (
    <>
      <path d="M6 10a6 6 0 1112 0c0 4.5 1.5 5.5 2 6.5H4c.5-1 2-2 2-6.5z" />
      <path d="M10 19.5a2 2 0 004 0" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.75" />
      <path d="M4.5 20.5c0-3.6 3.3-5.5 7.5-5.5s7.5 1.9 7.5 5.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.25" />
      <path d="M2.5 20c0-3.2 2.9-5 6.5-5s6.5 1.8 6.5 5" />
      <path d="M15.5 5.6a3.25 3.25 0 010 5.8M18 15.4c2.1.6 3.5 2.1 3.5 4.6" />
    </>
  ),
  phone: (
    <path d="M6.2 3.5h3l1.6 4.2-2 1.4a12 12 0 006.1 6.1l1.4-2 4.2 1.6v3a1.7 1.7 0 01-1.9 1.7A16.5 16.5 0 014.5 5.4a1.7 1.7 0 011.7-1.9z" />
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.9-6.5-11a6.5 6.5 0 0113 0c0 5.100-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  message: <path d="M4 5.5h16v10.500H9.500L4 20V5.500z" />,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  offline: (
    <>
      <path d="M4 4l16 16" />
      <path d="M8.600 15.800a5 5 0 016.800 0M5.300 12.300a9.500 9.500 0 013.400-2.200M18.700 12.300a9.500 9.500 0 00-5.200-2.700" />
      <path d="M12 19.300v.100" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  logout: (
    <>
      <path d="M14 4.500h4.500v15H14" />
      <path d="M10.500 8l-4 4 4 4M6.500 12H15" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 7.500V12l3 2" />
    </>
  ),
  eye: (
    <>
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" />
      <circle cx="12" cy="12" r="2.750" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4l9 15.500H3L12 4z" />
      <path d="M12 10v4.500M12 17v.100" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
