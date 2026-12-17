type IconProps = { className?: string };

export function IconDashboard({ className }: IconProps) {
  return (
    <svg className={className} width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth={1.75} />
      <rect x="13" y="3" width="8" height="5" rx="1" fill="none" stroke="currentColor" strokeWidth={1.75} />
      <rect x="13" y="10" width="8" height="11" rx="1" fill="none" stroke="currentColor" strokeWidth={1.75} />
      <rect x="3" y="13" width="8" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth={1.75} />
    </svg>
  );
}

export function IconForm({ className }: IconProps) {
  return (
    <svg className={className} width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M8 4h12v16H8V4Z M6 6H4v14h2 M10 9h8 M10 13h8 M10 17h5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconLeads({ className }: IconProps) {
  return (
    <svg className={className} width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 6h16v12H4V6Zm0 4h16M8 10h.01"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconLogout({ className }: IconProps) {
  return (
    <svg className={className} width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M10 17l5-5-5-5M15 12H4M19 5v14"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconMenu({ className }: IconProps) {
  return (
    <svg className={className} width={22} height={22} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
    </svg>
  );
}

export function IconUsers({ className }: IconProps) {
  return (
    <svg className={className} width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4ZM8 12a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm8 2c-2.67 0-8 1.34-8 4v1h16v-1c0-2.66-5.33-4-8-4ZM4 14c0-1.11.89-2 2-2h1a7.15 7.15 0 0 0 0 2H6a1 1 0 0 0-1 1v1h3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconClose({ className }: IconProps) {
  return (
    <svg className={className} width={22} height={22} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
    </svg>
  );
}