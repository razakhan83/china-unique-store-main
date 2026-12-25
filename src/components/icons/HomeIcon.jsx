/** The home tab of the phone bar: an outline, filled while it is the current page. */
export default function HomeIcon({ active = false }) {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} aria-hidden="true">
      <path
        d="M2 10.8Q2 9 3.35 7.8L9.7 2.35Q12 .4 14.3 2.35L20.65 7.8Q22 9 22 10.8V19Q22 22 19 22H16Q14.6 22 14.6 20.6V15A2.6 2.6 0 0 0 9.4 15V20.6Q9.4 22 8 22H5Q2 22 2 19Z"
        stroke="currentColor"
        strokeWidth={active ? 0.6 : 2}
        strokeLinejoin="round"
      />
    </svg>
  );
}
