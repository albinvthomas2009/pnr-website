import type {
  ApartmentTypeCode,
  ApartmentTypeGroup,
  ApartmentVariant,
} from '../data/luminaProject';

export type ConfigurationFilter = 'ALL' | ApartmentTypeCode;

export function filterApartmentGroups(
  groups: ApartmentTypeGroup[],
  filter: ConfigurationFilter
): ApartmentTypeGroup[] {
  if (filter === 'ALL') {
    return groups;
  }
  return groups.filter((group) => group.typeCode === filter);
}

export function filterApartmentVariants(
  variants: ApartmentVariant[],
  filter: ConfigurationFilter
): ApartmentVariant[] {
  if (filter === 'ALL') {
    return variants;
  }
  return variants.filter((variant) => variant.typeCode === filter);
}

export function formatAreaSqFt(value: number): string {
  const hasFraction = !Number.isInteger(value);
  return `${value.toLocaleString('en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })} sq. ft.`;
}

export function formatSignedSqFtDelta(diff: number): string {
  if (Math.abs(diff) < 0.005) {
    return 'Same';
  }
  const sign = diff > 0 ? '+' : '−';
  const abs = Math.abs(diff);
  const hasFraction = !Number.isInteger(Number(abs.toFixed(2)));
  return `${sign}${abs.toLocaleString('en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })} sq. ft.`;
}

export function getDefaultVariantForGroup(group: ApartmentTypeGroup): ApartmentVariant {
  return group.variants.find((variant) => variant.isPrimaryListing) ?? group.variants[0];
}

export function computeComparisonBarWidths(
  leftValue: number,
  rightValue: number
): { leftPct: number; rightPct: number } {
  const maxVal = Math.max(leftValue, rightValue);
  if (maxVal <= 0) {
    return { leftPct: 0, rightPct: 0 };
  }
  return {
    leftPct: Math.round((leftValue / maxVal) * 1000) / 10,
    rightPct: Math.round((rightValue / maxVal) * 1000) / 10,
  };
}
