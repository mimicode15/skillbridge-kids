import type { ItemId } from "@/lib/gameEngine";

export function ItemGlyph({ id, className = "h-16 w-16" }: { id: ItemId; className?: string }) {
  if (id === "cotton_tee") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden>
        <path d="M10 16 L22 10 H42 L54 16 L58 26 L48 30 V54 H16 V30 L6 26 Z" fill="#FFF8F1" stroke="#C4B5FD" strokeWidth="2" />
        <circle cx="32" cy="36" r="6" fill="#8ED9C4" />
      </svg>
    );
  }
  if (id === "classic_elephant_pants") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden>
        <path d="M18 8 H46 L44 28 L54 58 H40 L32 34 L24 58 H10 L20 28 Z" fill="#A9B8E8" stroke="#7C69C4" strokeWidth="2" />
        <circle cx="26" cy="24" r="3" fill="#F6C7A8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M18 8 H46 L44 28 L54 58 H40 L32 34 L24 58 H10 L20 28 Z" fill="#F3C6E4" stroke="#C4B5FD" strokeWidth="2" />
      <circle cx="24" cy="26" r="4" fill="#C9F3E4" />
      <circle cx="36" cy="38" r="4" fill="#E7D9FB" />
    </svg>
  );
}
