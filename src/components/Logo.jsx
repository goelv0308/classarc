import { APP_NAME } from '../data/constants';

export function Logo({ size = 32, showText = true }) {
  return (
    <span className="logo">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#0F766E" />
        <path
          d="M16 44C16 29.6406 25.402 18 37 18C41.58 18 45.82 19.72 49.2 22.64"
          stroke="#FFFFFF"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M22 44C22 33.5066 28.7157 25 37 25C40.1 25 42.98 26.1 45.35 28"
          stroke="#FCD34D"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="48" cy="24" r="4" fill="#FCD34D" />
        <circle cx="20" cy="44" r="3.5" fill="#FFFFFF" />
      </svg>
      {showText && <span>{APP_NAME}</span>}
    </span>
  );
}
