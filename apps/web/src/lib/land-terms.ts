import type { DeedOrigin, DocAvailability, LandUseType } from '@/types/property';

export const KERALA_TERM_TOOLTIPS = {
  thandaper:
    'Kerala revenue record number linking a landowner to their exact plot and village land-tax account.',
  pattayam:
    'Government-assigned title deed (patta) for assigned land—may carry transfer or sale conditions that need legal review.',
  ec:
    'Encumbrance Certificate (EC): official Sub-Registrar record listing past sales, mortgages, or registered charges on the plot.',
  titleDeed:
    'Registered sale, gift, or partition deed showing how the current seller acquired ownership.',
  digitalSketch:
    'Digital survey sketch issued by revenue/survey authorities showing plot measurements and adjoining survey lines.',
  landTaxReceipt:
    'Latest basic land-tax (karam) receipt from the Village Office showing revenue tax is currently paid.',
  possessionCertificate:
    'Village Office certificate stating the seller holds physical possession of the parcel.',
} as const;

export const LAND_USE_OPTIONS: { value: LandUseType; label: string }[] = [
  { value: 'GARDEN_DRY_LAND', label: 'Garden / Dry Land' },
  { value: 'PADDY_WETLAND', label: 'Paddy / Wetland' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'OTHER', label: 'Other' },
];

export const DEED_ORIGIN_OPTIONS: {
  value: DeedOrigin;
  label: string;
  tooltip?: string;
}[] = [
  { value: 'STANDALONE_DEED', label: 'Standalone Deed' },
  {
    value: 'PATTAYAM_GOVT_ASSIGNMENT',
    label: 'Pattayam / Govt Assignment',
    tooltip: KERALA_TERM_TOOLTIPS.pattayam,
  },
  { value: 'INHERITED', label: 'Inherited' },
  { value: 'OTHER', label: 'Other' },
];

export const DOC_AVAILABILITY_OPTIONS: { value: DocAvailability; label: string }[] = [
  { value: 'YES', label: 'Available' },
  { value: 'NO', label: 'Not available' },
  { value: 'NOT_STATED', label: 'Not stated' },
];

export const LAND_DOCUMENT_FIELDS: {
  key:
    | 'titleDeed'
    | 'encumbranceCertificate'
    | 'thandaper'
    | 'digitalSketch'
    | 'landTaxReceipt'
    | 'possessionCertificate';
  label: string;
  tooltip: string;
}[] = [
  {
    key: 'titleDeed',
    label: 'Title Deed',
    tooltip: KERALA_TERM_TOOLTIPS.titleDeed,
  },
  {
    key: 'encumbranceCertificate',
    label: 'Encumbrance Certificate (EC)',
    tooltip: KERALA_TERM_TOOLTIPS.ec,
  },
  {
    key: 'thandaper',
    label: 'Thandaper',
    tooltip: KERALA_TERM_TOOLTIPS.thandaper,
  },
  {
    key: 'digitalSketch',
    label: 'Digital Sketch',
    tooltip: KERALA_TERM_TOOLTIPS.digitalSketch,
  },
  {
    key: 'landTaxReceipt',
    label: 'Land Tax Receipt',
    tooltip: KERALA_TERM_TOOLTIPS.landTaxReceipt,
  },
  {
    key: 'possessionCertificate',
    label: 'Possession Certificate',
    tooltip: KERALA_TERM_TOOLTIPS.possessionCertificate,
  },
];

export function formatLandUseLabel(val?: LandUseType | null): string {
  return LAND_USE_OPTIONS.find((o) => o.value === val)?.label || 'Not stated';
}

export function formatDeedOriginLabel(val?: DeedOrigin | null): string {
  return DEED_ORIGIN_OPTIONS.find((o) => o.value === val)?.label || 'Not stated';
}

export function formatDocAvailability(val?: DocAvailability): string {
  if (val === 'YES') return 'Available';
  if (val === 'NO') return 'Not available';
  return 'Not stated';
}
