import type { ItemId } from "@/lib/gameEngine";

export function ItemGlyph({ id, className = "h-16 w-16" }: { id: ItemId; className?: string }) {
  if (id === "cotton_tee") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden>
        <path d="M10 16 L22 10 H42 L54 16 L58 26 L48 30 V54 H16 V30 L6 26 Z" fill="#FFF6E5" stroke="#143028" strokeWidth="3" />
        <circle cx="32" cy="36" r="6" fill="#1B5E3B" stroke="#143028" strokeWidth="3" />
      </svg>
    );
  }
  if (id === "classic_elephant_pants") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden>
        <path d="M18 8 H46 L44 28 L54 58 H40 L32 34 L24 58 H10 L20 28 Z" fill="#CDB8F0" stroke="#143028" strokeWidth="3" />
        <circle cx="26" cy="24" r="3" fill="#1B5E3B" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M18 8 H46 L44 28 L54 58 H40 L32 34 L24 58 H10 L20 28 Z" fill="#5C4A86" stroke="#143028" strokeWidth="3" />
      <circle cx="24" cy="26" r="4" fill="#E6DCF8" stroke="#143028" strokeWidth="2" />
      <circle cx="36" cy="38" r="4" fill="#F3ECFF" stroke="#143028" strokeWidth="2" />
    </svg>
  );
}
