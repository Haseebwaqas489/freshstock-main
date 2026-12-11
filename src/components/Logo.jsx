// Wordmark plus a simple mark: a price tag with a leaf-shaped notch
export function Logo({ size = 'md' }) {
  return (
    <div className={`logo logo-${size}`}>
      <svg viewBox="0 0 24 24" width={size === 'lg' ? 28 : 22} height={size === 'lg' ? 28 : 22} aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="var(--accent)" />
        <path d="M7 16.5c0-5 3.6-8.5 10-9-.3 6.3-3.9 9.8-9 9.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M7.5 16.2 12.5 11" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span>FreshStock</span>
    </div>
  )
}
