type IconProps = {
  className?: string;
};

export function IconArrowLeft({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={18}
      height={18}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M19 12H6.83M11 7l-5 5 5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconEye({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={22}
      height={22}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
      />
      <circle cx={12} cy={12} r={3} fill="none" stroke="currentColor" strokeWidth={1.75} />
    </svg>
  );
}

export function IconEyeOff({ className }: IconProps) {
  return (
    <svg
      className={className}
      width={22}
      height={22}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M9.88 9.88a3 3 0 1 0 4.24 4.24M6.1 6.1 3 3m18 18-3.1-3.1M10.73 5.08A10.94 10.94 0 0 1 12 5c6.5 0 10 7 10 7a17.2 17.2 0 0 1-4.06 5.23M6.61 6.61A17.3 17.3 0 0 0 2 12s3.5 7 10 7a10.9 10.9 0 0 0 5.39-1.42"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
