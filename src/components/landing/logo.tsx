import { DraftingCompass } from 'lucide-react';

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#a3432d] text-[#fff8e9]">
        <DraftingCompass size={21} strokeWidth={1.8} />
      </span>
      <span className="build-logo-wordmark font-sans text-xl font-semibold tracking-[-0.065em]">BuildSpace</span>
    </span>
  );
}
