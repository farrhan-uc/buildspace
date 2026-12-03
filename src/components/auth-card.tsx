'use client';

import Image from 'next/image';

export function AuthCard({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="account-frame">
      <div className="account-form">
        <div className="account-heading">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {children}
      </div>
      <div className="account-visual">
        <Image
          src="/images/buildspace/finishes.webp"
          alt=""
          fill
          sizes="(max-width: 760px) 1px, (max-width: 1200px) 48vw, 580px"
        />
      </div>
    </div>
  );
}
