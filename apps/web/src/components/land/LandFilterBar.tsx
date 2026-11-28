import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { InfoTooltip } from '@/components/ui/info-tooltip';
import { KERALA_TERM_TOOLTIPS, LAND_USE_OPTIONS, formatLandUseLabel } from '@/lib/land-terms';
import type { LandUseType } from '@/types/property';
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  Heart,
  User,
  Building2,
  FileCheck2,
} from 'lucide-react';

export type AreaUnit = 'sq_ft' | 'cent' | 'acre';
export type PriceMode = 'total' | 'rate';
export type LandUseFilter = '' | 'EXCLUDE_PADDY' | LandUseType;

export interface LandFiltersState {
  search: string;
  areaUnit: AreaUnit;
  minArea: string;
  maxArea: string;
  priceMode: PriceMode;
  minVal: string;
  maxVal: string;
  facing: string;
  minRoadWidthFt: string;
  boundaryWall: '' | 'true';
  titleStatus: string;
  landUse: LandUseFilter;
  thandaperAvailable: boolean;
  sellerType: '' | 'INDIVIDUAL' | 'BUSINESS';
  onlySaved: boolean;
}

export const INITIAL_LAND_FILTERS: LandFiltersState = {
  search: '',
  areaUnit: 'sq_ft',
  minArea: '',
  maxArea: '',
  priceMode: 'total',
  minVal: '',
  maxVal: '',
  facing: '',
  minRoadWidthFt: '',
  boundaryWall: '',
  titleStatus: '',
  landUse: '',
  thandaperAvailable: false,
  sellerType: '',
  onlySaved: false,
};

interface LandFilterBarProps {
  filters: LandFiltersState;
  onChange: (next: LandFiltersState) => void;
  onJumpCity: (city: 'ALL' | 'BENGALURU' | 'KOCHI') => void;
  activeCity: 'ALL' | 'BENGALURU' | 'KOCHI';
  savedCount: number;
}

const FACING_OPTIONS = ['East', 'North', 'North-East', 'West', 'South', 'South-East'];
const TITLE_OPTIONS = ['A-Khata', 'Clear Title', 'RERA Approved', 'DTCP Approved', 'B-Khata'];

function formatNumericDisplay(raw: string): string {
  if (!raw) return '';
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return '';
  return Number(cleaned).toLocaleString('en-IN');
}

function CurrencyNumberInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (raw: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative flex-1">
      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground pointer-events-none">
        ₹
      </span>
      <Input
        type="text"
        inputMode="numeric"
        value={formatNumericDisplay(value)}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
        placeholder={placeholder}
        className="h-9 pl-6 pr-2.5 text-xs rounded-xl bg-background font-medium"
      />
    </div>
  );
}

export function LandFilterBar({
  filters,
  onChange,
  onJumpCity,
  activeCity,
  savedCount,
}: LandFilterBarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setFiltersOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const update = <K extends keyof LandFiltersState>(key: K, val: LandFiltersState[K]) => {
    onChange({ ...filters, [key]: val });
  };

  const hasBudget = Boolean(filters.minVal || filters.maxVal);
  const hasArea = Boolean(filters.minArea || filters.maxArea);

  const filterBadgeCount = [
    hasBudget,
    hasArea,
    Boolean(filters.facing),
    Boolean(filters.minRoadWidthFt),
    Boolean(filters.boundaryWall),
    Boolean(filters.titleStatus),
    Boolean(filters.landUse),
    Boolean(filters.sellerType),
  ].filter(Boolean).length;

  const unitLabel =
    filters.areaUnit === 'sq_ft' ? 'Sq.Ft' : filters.areaUnit === 'cent' ? 'Cent' : 'Acre';

  const activeChips: { id: string; label: string; onClear: () => void }[] = [];
  if (hasBudget) {
    const minFmt = filters.minVal ? Number(filters.minVal).toLocaleString('en-IN') : '0';
    const maxFmt = filters.maxVal ? Number(filters.maxVal).toLocaleString('en-IN') : '∞';
    activeChips.push({
      id: 'budget',
      label:
        filters.priceMode === 'total'
          ? `₹${minFmt}–${maxFmt} L`
          : `₹${minFmt}–${maxFmt}/sq.ft`,
      onClear: () => onChange({ ...filters, minVal: '', maxVal: '' }),
    });
  }
  if (hasArea) {
    activeChips.push({
      id: 'area',
      label: `${filters.minArea || '0'}–${filters.maxArea || '∞'} ${unitLabel}`,
      onClear: () => onChange({ ...filters, minArea: '', maxArea: '' }),
    });
  }
  if (filters.landUse === 'EXCLUDE_PADDY') {
    activeChips.push({
      id: 'landUse',
      label: 'Exclude Paddy / Wetland',
      onClear: () => update('landUse', ''),
    });
  } else if (filters.landUse) {
    activeChips.push({
      id: 'landUse',
      label: formatLandUseLabel(filters.landUse),
      onClear: () => update('landUse', ''),
    });
  }
  if (filters.facing) {
    activeChips.push({
      id: 'facing',
      label: `${filters.facing} Facing`,
      onClear: () => update('facing', ''),
    });
  }
  if (filters.minRoadWidthFt) {
    activeChips.push({
      id: 'road',
      label: `${filters.minRoadWidthFt}ft+ Road`,
      onClear: () => update('minRoadWidthFt', ''),
    });
  }
  if (filters.titleStatus) {
    activeChips.push({
      id: 'title',
      label: `Seller says: ${filters.titleStatus}`,
      onClear: () => update('titleStatus', ''),
    });
  }
  if (filters.boundaryWall === 'true') {
    activeChips.push({
      id: 'wall',
      label: 'Boundary Wall',
      onClear: () => update('boundaryWall', ''),
    });
  }
  if (filters.sellerType) {
    activeChips.push({
      id: 'seller',
      label: filters.sellerType === 'INDIVIDUAL' ? 'Listed as Owner' : 'Listed as Developer',
      onClear: () => update('sellerType', ''),
    });
  }

  return (
    <div
      ref={barRef}
      className="relative border-b border-border bg-background/95 backdrop-blur-md px-4 sm:px-6 py-2 z-40"
    >
      {/* Single Slim Filter Row */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
        <div className="relative w-44 sm:w-56 shrink-0">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={filters.search}
            onChange={(e) => update('search', e.target.value)}
            placeholder="Search locality or layout..."
            className="pl-8 h-8 rounded-full text-xs bg-card"
          />
        </div>

        {/* Collapsed-by-Default Filters Trigger */}
        <Button
          type="button"
          variant={filtersOpen || filterBadgeCount > 0 ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFiltersOpen(!filtersOpen)}
          className="rounded-full h-8 px-3.5 text-xs font-semibold gap-1.5 shrink-0"
        >
          <SlidersHorizontal size={13} />
          <span>Filters</span>
          {filterBadgeCount > 0 && (
            <Badge
              variant="secondary"
              className="px-1.5 py-0 text-[10px] h-4 font-bold bg-background text-foreground"
            >
              {filterBadgeCount}
            </Badge>
          )}
        </Button>

        {/* Optional Quick Chip: Thandaper Available */}
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => update('thandaperAvailable', !filters.thandaperAvailable)}
            className={`h-8 px-3 rounded-full text-xs font-semibold border transition-all inline-flex items-center gap-1.5 cursor-pointer ${
              filters.thandaperAvailable
                ? 'bg-accent text-white border-accent'
                : 'bg-card text-foreground/85 border-border hover:bg-muted/40'
            }`}
          >
            <FileCheck2 size={13} />
            <span>Thandaper available</span>
          </button>
          <InfoTooltip text={KERALA_TERM_TOOLTIPS.thandaper} label="What is Thandaper?" />
        </div>

        {/* Saved Shortlist Chip */}
        <button
          type="button"
          onClick={() => update('onlySaved', !filters.onlySaved)}
          className={`h-8 px-3 rounded-full text-xs font-semibold border transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
            filters.onlySaved
              ? 'bg-rose-500 text-white border-rose-500'
              : 'bg-card text-foreground/85 border-border hover:bg-muted/40'
          }`}
        >
          <Heart size={13} className={filters.onlySaved ? 'fill-current' : 'text-rose-500'} />
          <span>Saved</span>
          {savedCount > 0 && (
            <Badge
              variant="secondary"
              className="px-1.5 py-0 text-[10px] h-4 bg-black/15 text-inherit border-0"
            >
              {savedCount}
            </Badge>
          )}
        </button>

        {/* Active Removable Filter Chips */}
        {activeChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={chip.onClear}
            className="h-8 px-3 rounded-full text-xs font-semibold bg-accent/12 text-accent border border-accent/35 hover:bg-accent/20 inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <span>{chip.label}</span>
            <X size={12} />
          </button>
        ))}

        {(activeChips.length > 0 || filters.onlySaved || filters.thandaperAvailable || filters.search) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(INITIAL_LAND_FILTERS)}
            className="rounded-full h-8 px-2.5 text-xs text-muted-foreground gap-1 shrink-0 ml-auto"
          >
            <RotateCcw size={12} />
            Clear all
          </Button>
        )}
      </div>

      {/* Collapsed-by-default Overlay Filter Panel */}
      {filtersOpen && (
        <div className="absolute left-4 right-4 sm:left-6 sm:right-auto sm:w-[640px] top-12 p-5 rounded-3xl bg-popover border border-border shadow-2xl z-[600] space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-sm font-bold text-foreground">Filter Land & Plots</h3>
            <div className="flex items-center gap-2">
              {filterBadgeCount > 0 && (
                <button
                  type="button"
                  onClick={() => onChange(INITIAL_LAND_FILTERS)}
                  className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  Reset all
                </button>
              )}
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="p-1 rounded-full hover:bg-muted text-muted-foreground cursor-pointer"
                aria-label="Close filters"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Budget / Rate */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">Budget / Rate</span>
                <div className="grid grid-cols-2 p-0.5 rounded-xl bg-muted border border-border">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...filters, priceMode: 'total', minVal: '', maxVal: '' })
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      filters.priceMode === 'total'
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Total (₹ L)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...filters, priceMode: 'rate', minVal: '', maxVal: '' })
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      filters.priceMode === 'rate'
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    ₹/sq.ft
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <CurrencyNumberInput
                  value={filters.minVal}
                  onChange={(v) => update('minVal', v)}
                  placeholder={filters.priceMode === 'total' ? 'Min Lakh' : 'Min ₹/sq.ft'}
                />
                <span className="text-muted-foreground text-xs">–</span>
                <CurrencyNumberInput
                  value={filters.maxVal}
                  onChange={(v) => update('maxVal', v)}
                  placeholder={filters.priceMode === 'total' ? 'Max Lakh' : 'Max ₹/sq.ft'}
                />
              </div>
            </div>

            {/* Plot Area */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">Plot Area</span>
                <div className="grid grid-cols-3 p-0.5 rounded-xl bg-muted border border-border">
                  {(
                    [
                      { id: 'sq_ft', label: 'Sq.Ft' },
                      { id: 'cent', label: 'Cent' },
                      { id: 'acre', label: 'Acre' },
                    ] as const
                  ).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() =>
                        onChange({ ...filters, areaUnit: u.id, minArea: '', maxArea: '' })
                      }
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        filters.areaUnit === u.id
                          ? 'bg-accent text-white shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  step="any"
                  placeholder={`Min ${unitLabel}`}
                  value={filters.minArea}
                  onChange={(e) => update('minArea', e.target.value)}
                  className="h-9 text-xs rounded-xl bg-background"
                />
                <span className="text-muted-foreground text-xs">–</span>
                <Input
                  type="number"
                  step="any"
                  placeholder={`Max ${unitLabel}`}
                  value={filters.maxArea}
                  onChange={(e) => update('maxArea', e.target.value)}
                  className="h-9 text-xs rounded-xl bg-background"
                />
              </div>
            </div>

            {/* Land Use Type (including Exclude Paddy / Wetland) */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-foreground block">
                Land Use (Seller-Declared)
              </span>
              <select
                value={filters.landUse}
                onChange={(e) => update('landUse', e.target.value as LandUseFilter)}
                className="w-full h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
              >
                <option value="">Any Land Use</option>
                <option value="EXCLUDE_PADDY">Exclude Paddy / Wetland</option>
                {LAND_USE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Facing & Road Width */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-foreground block">Facing & Road Width</span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={filters.facing}
                  onChange={(e) => update('facing', e.target.value)}
                  className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">Any Facing</option>
                  {FACING_OPTIONS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <select
                  value={filters.minRoadWidthFt}
                  onChange={(e) => update('minRoadWidthFt', e.target.value)}
                  className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">Any Road</option>
                  <option value="20">20ft+ Road</option>
                  <option value="30">30ft+ Road</option>
                  <option value="40">40ft+ Road</option>
                </select>
              </div>
            </div>

            {/* Seller-declared Title Status & Boundary Wall */}
            <div className="sm:col-span-2 space-y-2">
              <span className="text-xs font-bold text-foreground block">
                Seller-Declared Status & Boundary
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={filters.titleStatus}
                  onChange={(e) => update('titleStatus', e.target.value)}
                  className="flex-1 h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">Any Declared Status</option>
                  {TITLE_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      Seller says: {t}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    update('boundaryWall', filters.boundaryWall === 'true' ? '' : 'true')
                  }
                  className={`h-9 px-3 rounded-xl text-xs font-semibold border cursor-pointer shrink-0 ${
                    filters.boundaryWall === 'true'
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-input hover:bg-muted/40'
                  }`}
                >
                  Boundary Wall
                </button>
              </div>
            </div>
          </div>

          {/* Seller-declared Type & City Jump Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  update('sellerType', filters.sellerType === 'INDIVIDUAL' ? '' : 'INDIVIDUAL')
                }
                className={`h-8 px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                  filters.sellerType === 'INDIVIDUAL'
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background text-foreground border-border'
                }`}
              >
                <User size={13} />
                Listed as Owner
              </button>
              <button
                type="button"
                onClick={() =>
                  update('sellerType', filters.sellerType === 'BUSINESS' ? '' : 'BUSINESS')
                }
                className={`h-8 px-3 rounded-full text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                  filters.sellerType === 'BUSINESS'
                    ? 'bg-accent text-white border-accent'
                    : 'bg-background text-foreground border-border'
                }`}
              >
                <Building2 size={13} />
                Listed as Developer
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground font-medium">Jump:</span>
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: 'BENGALURU', label: 'Bengaluru' },
                  { id: 'KOCHI', label: 'Kochi' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onJumpCity(c.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                    activeCity === c.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
