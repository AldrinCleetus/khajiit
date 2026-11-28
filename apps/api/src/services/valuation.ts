/**
 * Real Estate Locality Valuation Engine (₹/sq.ft & ₹/cent)
 *
 * Evaluates a property listing against local active/sold peers in the same
 * category + priceType + locality/city using deterministic median & IQR bands.
 */

export type ValuationTier = 'GREAT_DEAL' | 'FAIR_PRICE' | 'OVERPRICED' | 'PENDING';

export interface PropertyValuationResult {
  tier: ValuationTier;
  ratePerSqFt: number;
  medianRatePerSqFt: number;
  marketEstimateMin: number;
  marketEstimateMax: number;
  sampleCount: number;
}

export function calculatePropertyValuation(
  totalPrice: number,
  areaSqFt: number | null | undefined,
  peerRatesPerSqFt: number[],
  fallbackLocalityMedianRate?: number
): PropertyValuationResult {
  if (!areaSqFt || areaSqFt <= 0 || totalPrice <= 0) {
    return {
      tier: 'PENDING',
      ratePerSqFt: 0,
      medianRatePerSqFt: 0,
      marketEstimateMin: 0,
      marketEstimateMax: 0,
      sampleCount: 0,
    };
  }

  const ratePerSqFt = Math.round(totalPrice / areaSqFt);
  const validPeers = peerRatesPerSqFt.filter((r) => r > 0).sort((a, b) => a - b);

  let medianRate: number;
  let lowRate: number;
  let highRate: number;

  if (validPeers.length >= 3) {
    const mid = Math.floor(validPeers.length / 2);
    medianRate =
      validPeers.length % 2 === 0
        ? (validPeers[mid - 1] + validPeers[mid]) / 2
        : validPeers[mid];
    const p25 = validPeers[Math.floor(validPeers.length * 0.25)];
    const p75 = validPeers[Math.floor(validPeers.length * 0.75)];
    lowRate = Math.min(p25, medianRate * 0.92);
    highRate = Math.max(p75, medianRate * 1.08);
  } else {
    medianRate = fallbackLocalityMedianRate && fallbackLocalityMedianRate > 0
      ? fallbackLocalityMedianRate
      : ratePerSqFt;
    lowRate = medianRate * 0.92;
    highRate = medianRate * 1.08;
  }

  const marketEstimateMin = Math.round(lowRate * areaSqFt);
  const marketEstimateMax = Math.round(highRate * areaSqFt);

  let tier: ValuationTier = 'FAIR_PRICE';
  if (validPeers.length === 0 && !fallbackLocalityMedianRate) {
    tier = 'PENDING';
  } else if (ratePerSqFt < lowRate) {
    tier = 'GREAT_DEAL';
  } else if (ratePerSqFt > highRate) {
    tier = 'OVERPRICED';
  }

  return {
    tier,
    ratePerSqFt,
    medianRatePerSqFt: Math.round(medianRate),
    marketEstimateMin,
    marketEstimateMax,
    sampleCount: validPeers.length,
  };
}
