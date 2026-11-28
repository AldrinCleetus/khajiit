import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type ValuationStatus =
  | 'great'
  | 'fair'
  | 'overpriced'
  | 'pending'
  | 'GREAT_DEAL'
  | 'FAIR_PRICE'
  | 'OVERPRICED'
  | 'PENDING';

interface ValuationBadgeProps {
  status: ValuationStatus;
}

export function ValuationBadge({ status }: ValuationBadgeProps) {
  const normalized = status.toLowerCase();
  if (normalized === 'pending') return null;

  let label = '';
  let colorClass = '';
  let dotClass = '';

  if (normalized === 'great' || normalized === 'great_deal') {
    label = 'Great Deal';
    colorClass = 'bg-slate-950/90 text-emerald-300 border-emerald-500/60';
    dotClass = 'bg-emerald-400';
  } else if (normalized === 'fair' || normalized === 'fair_price') {
    label = 'Fair Price';
    colorClass = 'bg-slate-950/90 text-amber-300 border-amber-500/60';
    dotClass = 'bg-amber-400';
  } else if (normalized === 'overpriced') {
    label = 'Overpriced';
    colorClass = 'bg-slate-950/90 text-rose-300 border-rose-500/60';
    dotClass = 'bg-rose-400';
  } else {
    return null;
  }

  return (
    <Badge
      variant="outline"
      className={cn(
        'flex items-center gap-1.5 shadow-md font-bold rounded-full backdrop-blur-sm',
        colorClass
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', dotClass)} />
      {label}
    </Badge>
  );
}
