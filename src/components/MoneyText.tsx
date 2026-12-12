"use client";

import { useEffect, useState } from "react";

export function MoneyText({ value, className = "" }: { value: string; className?: string }) {
  const [pop, setPop] = useState(false);
  const [seen, setSeen] = useState(value);

  useEffect(() => {
    if (seen === value) return;
    setSeen(value);
    setPop(true);
    const timer = window.setTimeout(() => setPop(false), 220);
    return () => window.clearTimeout(timer);
  }, [seen, value]);

  return <span className={`${pop ? "coin-pop" : ""} ${className}`}>{value}</span>;
}
