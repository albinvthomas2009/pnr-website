import type { SampleBookingUnit } from '../data/luminaProject';

export interface DemoEnquiryFormValues {
  fullName: string;
  email: string;
  phone: string;
  notes: string;
}

export interface DemoEnquiryValidationResult {
  isValid: boolean;
  errors: Partial<Record<keyof DemoEnquiryFormValues, string>>;
}

export function addSampleUnitToShortlist(
  current: string[],
  sampleId: string
): string[] {
  if (current.includes(sampleId)) {
    return current;
  }
  return [...current, sampleId];
}

export function removeSampleUnitFromShortlist(
  current: string[],
  sampleId: string
): string[] {
  return current.filter((id) => id !== sampleId);
}

export function getSampleUnitsForVariant(
  units: SampleBookingUnit[],
  variantId: string
): SampleBookingUnit[] {
  return units.filter((unit) => unit.variantId === variantId);
}

export function validateDemoEnquiry(
  values: DemoEnquiryFormValues,
  shortlistCount: number
): DemoEnquiryValidationResult & { shortlistError?: string } {
  const errors: Partial<Record<keyof DemoEnquiryFormValues, string>> = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  const digitsOnly = values.phone.replace(/\D/g, '');
  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    errors.phone = 'Please enter a valid phone number (7 to 15 digits).';
  }

  const shortlistError =
    shortlistCount === 0
      ? 'Please add at least one sample unit to your demonstration shortlist before submitting.'
      : undefined;

  return {
    isValid: Object.keys(errors).length === 0 && !shortlistError,
    errors,
    shortlistError,
  };
}
