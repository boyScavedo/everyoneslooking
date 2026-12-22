'use client';
import { useEffect, useState } from 'react';

/** Reads the running game about ten times a second. Renders again only when the answer changed. */
export function useLive<T>(read: () => T, ms = 100): T {
  const [value, set] = useState(read);
  useEffect(() => {
    const id = setInterval(() => set((old) => {
      const next = read();
      return JSON.stringify(next) === JSON.stringify(old) ? old : next;
    }), ms);
    return () => clearInterval(id);
    // read only looks at the game, never at props, so the first one stays good
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms]);
  return value;
}
