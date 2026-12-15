export function EquiBrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="8"
        fill="#141B24"
        stroke="#D99B52"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      <path
        d="M13 28C13 23.5 14.5 19.5 17 16.5L15.5 12L19.5 13.5L22.5 10.5L23.5 14.2C26.2 15.8 28 18.6 28 21.8C28 23.4 26.8 24.5 25.2 24.5C23.8 24.5 22.8 23.5 22 22.2C20.5 23.2 19.6 25.4 19.5 28H13Z"
        stroke="#F1F5F9"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="22.8" cy="17.2" r="1.1" fill="#D99B52" />
    </svg>
  );
}
