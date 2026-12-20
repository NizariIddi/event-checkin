export default function Brand({ className = "", compact = false }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-display text-lg font-bold ${className}`}
    >
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H7Q4 4 4 7V11M21 4H25Q28 4 28 7V11M4 21V25Q4 28 7 28H11M28 21V25Q28 28 25 28H21" />
        <path d="m10 16 4 4 8-9" />
      </svg>
      <span className={compact ? "hidden md:inline" : ""}>Event Check-in</span>
    </span>
  );
}
