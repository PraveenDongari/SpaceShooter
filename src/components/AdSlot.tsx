import type { AdSlotPosition } from '../services/adService';

interface AdSlotProps {
  position: AdSlotPosition;
}

/**
 * Fixed-dimension advertisement container.
 * Strictly limited to two placements: 'top' (above gameplay) and 'bottom' (below gameplay).
 * Retains reserved space when Google H5 Games Ads are unavailable to prevent layout shifts.
 */
export function AdSlot({ position }: AdSlotProps) {
  return (
    <aside
      aria-label={position === 'top' ? 'Top advertisement space' : 'Bottom advertisement space'}
      data-ad-slot={position}
      className="w-full max-w-[728px] mx-auto shrink-0"
    >
      <div className="w-full h-[50px] sm:h-[90px] rounded-md border border-slate-800/80 bg-[#0b101b] flex items-center justify-center overflow-hidden">
        <span className="text-[11px] tracking-wide text-slate-600 select-none">
          Reserved Ad Space
        </span>
      </div>
    </aside>
  );
}
