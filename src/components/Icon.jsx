const iconPaths = {
  orbit: (
    <>
      <circle cx="12" cy="12" r="5.5" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)" />
      <circle cx="19.4" cy="6.8" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  rotate: (
    <>
      <path d="M20 7v5h-5" />
      <path d="M19.1 12a7.2 7.2 0 1 1-2.2-5.1L20 10" />
    </>
  ),
  explode: (
    <>
      <path d="M9 9 5 5m0 4V5h4M15 9l4-4m-4 0h4v4M9 15l-4 4m4 0H5v-4M15 15l4 4m0-4v4h-4" />
      <rect x="10" y="10" width="4" height="4" rx=".5" />
    </>
  ),
  reset: (
    <>
      <path d="M4 4v6h6" />
      <path d="M5.5 9A8 8 0 1 1 4 14" />
    </>
  ),
  arrow: (
    <>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </>
  ),
};

export default function Icon({ name, size = 18, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {iconPaths[name] ?? iconPaths.orbit}
    </svg>
  );
}
