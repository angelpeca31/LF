export function Dumbbell() {
  return (
    <g data-equipment="dumbbell">
      <rect x="-17" y="-3" width="34" height="6" rx="3" fill="#8e91a8" />
      <rect x="-22" y="-12" width="10" height="24" rx="4" fill="#55566e" />
      <rect x="12" y="-12" width="10" height="24" rx="4" fill="#55566e" />
      <path d="M-19-8v15M15-8v15" stroke="#b4b1cc" strokeWidth="2" />
    </g>
  );
}
export function Bench() {
  return (
    <g data-equipment="bench">
      <rect x="255" y="241" width="88" height="12" rx="5" fill="#8a6fb1" />
      <path d="M267 253v93m63-93v93" stroke="#8c92a8" strokeWidth="7" />
      <path d="M260 345h18m43 0h18" stroke="#6f7389" strokeWidth="5" />
    </g>
  );
}
export function Mat() {
  return <path data-equipment="mat" d="M18 353H330l12 8H12Z" fill="#cbb4ed" />;
}
