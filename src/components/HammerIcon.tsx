/** Sovelluksen logo: vino vasara. Väri tulee currentColorista. */
export function HammerIcon({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      {/* Varsi */}
      <path d="M3.5 20.5 13 11" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {/* Pää: lyöntipinta oikealla alhaalla, kapeneva kynsi vasemmalla ylhäällä */}
      <path d="M20.5 12 17 15.5 9.8 8.3 11.5 3.8 13.5 4.9z" fill="currentColor" />
    </svg>
  );
}
