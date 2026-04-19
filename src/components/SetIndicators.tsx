import React from 'react';
import { Check } from 'lucide-react';

interface SetIndicatorsProps {
  totalSets: number;
  currentSet: number; // 1-based, 0 means not started
  completedSets: number;
}

const SetIndicators: React.FC<SetIndicatorsProps> = ({ totalSets, currentSet, completedSets }) => {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {Array.from({ length: totalSets }).map((_, i) => {
        const idx = i + 1;
        const done = idx <= completedSets;
        const active = idx === currentSet && !done;
        return (
          <div
            key={i}
            className={[
              'flex items-center justify-center rounded-full border transition-all duration-300',
              'h-9 w-9 text-sm font-semibold',
              done
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : active
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.45)] scale-110'
                : 'bg-zinc-900 border-zinc-700 text-zinc-500',
            ].join(' ')}
            title={`Set ${idx}`}
          >
            {done ? <Check className="h-4 w-4" /> : idx}
          </div>
        );
      })}
    </div>
  );
};

export default SetIndicators;
