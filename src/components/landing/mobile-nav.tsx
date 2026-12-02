'use client';

import { useRef, type ReactNode } from 'react';

export function MobileNav({ children }: { children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);

  return (
    <details
      className="home-mobile-menu"
      ref={menu}
      onClick={(event) => {
        if ((event.target as Element).closest('a') && menu.current) menu.current.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !menu.current?.open) return;
        menu.current.open = false;
        menu.current.querySelector('summary')?.focus();
      }}
    >
      {children}
    </details>
  );
}
