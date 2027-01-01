import type { SVGProps } from "react";

export type IconName = "mail" | "lock" | "eye" | "eye-off" | "users" | "calendar" | "coins" | "crown" | "building" | "briefcase" | "dumbbell" | "sun" | "moon" | "close" | "check";

/** Local SVG icons: no icon CDN or additional icon package required. */
export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    "eye-off": <><path d="m3 3 18 18M10.6 5.1A12 12 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3 4M6 6a20 20 0 0 0-4 6s3.5 7 10 7a12 12 0 0 0 5-1M10 10a3 3 0 0 0 4 4" /></>,
    users: <><circle cx="9" cy="7" r="4" /><path d="M2 21v-3a7 7 0 0 1 14 0v3M16 3a4 4 0 0 1 0 8M22 21v-3a7 7 0 0 0-4-6" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 11h18m-14 4h1m4 0h1m4 0h1m-11 3h1m4 0h1" /></>,
    coins: <><ellipse cx="9" cy="11" rx="7" ry="3" /><path d="M2 11v7c0 4 14 4 14 0v-7M2 14.5c0 4 14 4 14 0" /><ellipse cx="15" cy="5" rx="7" ry="3" /><path d="M8 5v3m14-3v7c0 2-3 3-6 3" /></>,
    crown: <><path d="m3 6 4 4 5-7 5 7 4-4-2 12H5L3 6Zm3 15h12" /></>,
    building: <><path d="M9 21V3h10v18M9 8H3v13h18M13 7h2m-2 4h2m-2 4h2M6 12v1m0 3v1m7 4v-3h2v3" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M8 7v14M16 7v14" /></>,
    dumbbell: <><path d="m6.5 6.5 11 11m-14-10 4-4 4 4-4 4-4-4Zm9 9 4-4 4 4-4 4-4-4ZM2 6l4-4m12 20 4-4" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
    moon: <path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    check: <path d="m5 12 4 4L19 6" />,
  };
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
