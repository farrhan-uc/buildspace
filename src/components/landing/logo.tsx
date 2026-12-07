import { brandMark } from '@/lib/brand-mark';

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <svg aria-hidden="true" className="h-9 w-9 shrink-0" viewBox={`0 0 ${brandMark.size} ${brandMark.size}`} width="36" height="36">
        <rect width={brandMark.size} height={brandMark.size} rx={brandMark.radius} fill={brandMark.background} />
        {brandMark.shapes.map(({ d, fill }) => <path key={d} d={d} fill={fill} />)}
      </svg>
      <span className="build-logo-wordmark font-sans text-xl font-bold tracking-[-0.045em]">BuildSpace</span>
    </span>
  );
}
