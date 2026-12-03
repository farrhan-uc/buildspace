'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';

export function NavigationMenu({ label = 'Menu', children }: { label?: string; children: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const toggle = useRef<HTMLElement>(null);

  useEffect(() => {
    function closeOutside(event: Event) {
      const current = menu.current;
      if (current?.open && event.target instanceof Node && !current.contains(event.target)) {
        current.open = false;
      }
    }

    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, []);

  function closeAndRestoreFocus() {
    if (!menu.current?.open) return;
    menu.current.open = false;
    toggle.current?.focus({ preventScroll: true });
  }

  return (
    <details
      className="build-nav-menu"
      ref={menu}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !menu.current?.open) return;
        event.preventDefault();
        closeAndRestoreFocus();
      }}
    >
      <summary className="build-nav-toggle" aria-label={label} ref={toggle}>
        <Menu size={21} className="build-nav-open-icon" aria-hidden="true" />
        <X size={21} className="build-nav-close-icon" aria-hidden="true" />
        <span className="build-nav-toggle-label">{label}</span>
      </summary>
      <div
        className="build-nav-panel"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a,button')) closeAndRestoreFocus();
        }}
      >
        {children}
      </div>
    </details>
  );
}
