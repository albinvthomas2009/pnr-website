import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, MapPin, Plus, Trash2 } from 'lucide-react';
import { APARTMENT_VARIANTS } from '../data/luminaProject';
import { drawingLabel, plansFor } from '../residence/levels';
import { byLevel, variantFloors, type Level } from '../residence/plan';
import { formatAreaSqFt } from '../utils/apartmentFilters';
import {
  addSampleUnitToShortlist,
  type DemoEnquiryFormValues,
  removeSampleUnitFromShortlist,
  validateDemoEnquiry,
} from '../utils/bookingDemoLogic';
import type { ViewingBookingContext } from '../App';

interface BookingSimulationSectionProps {
  selectedVariantId: string;
  onSelectVariantId: (variantId: string) => void;
  selectedFloor: Level;
  onSelectFloor: (floor: Level) => void;
  bookingContext: ViewingBookingContext | null;
  onClearBookingContext: () => void;
}

const INITIAL_FORM: DemoEnquiryFormValues = {
  fullName: '',
  email: '',
  phone: '',
  notes: '',
};

export function BookingSimulationSection({
  selectedVariantId,
  onSelectVariantId,
  selectedFloor: preferredFloor,
  onSelectFloor,
  bookingContext,
  onClearBookingContext,
}: BookingSimulationSectionProps) {
  const activeVariant = APARTMENT_VARIANTS.find((v) => v.id === selectedVariantId) ?? APARTMENT_VARIANTS[0];

  const floors = variantFloors(activeVariant.id);
  const selectedFloor = floors.includes(preferredFloor) ? preferredFloor : floors[0];
  const key = activeVariant.id + '/' + selectedFloor;

  const [shortlistIds, setShortlistIds] = useState<string[]>([]);
  const [formValues, setFormValues] = useState<DemoEnquiryFormValues>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof DemoEnquiryFormValues, string>> & { shortlist?: string }
  >({});
  const [submittedDemoRef, setSubmittedDemoRef] = useState<{
    referenceCode: string;
    submittedAt: string;
    applicantName: string;
    draft: string;
    floorNote: string;
    roomNote?: string;
    unitLabels: string[];
  } | null>(null);

  useEffect(() => {
    if (!bookingContext) return;
    if (bookingContext.drawingId) {
      const id = bookingContext.drawingId + '/' + bookingContext.floor;
      setShortlistIds((prev) => addSampleUnitToShortlist(prev, id));
    }
    setFormErrors({});
    setSubmittedDemoRef(null);
  }, [bookingContext]);

  const shortlistedUnits = shortlistIds.map((sampleId) => {
    const [variantId, floor] = sampleId.split('/');
    const level = floor as Level;
    const plan = plansFor(level).find((d) => d.id === variantId);
    const title =
      APARTMENT_VARIANTS.find((v) => v.id === variantId)?.variantTitle ?? (plan ? drawingLabel(plan) : '');
    return { title, sampleId, sampleLabel: byLevel(level).label };
  });

  function handleAddUnit(sampleId: string) {
    setShortlistIds((prev) => addSampleUnitToShortlist(prev, sampleId));
    setFormErrors((prev) => ({ ...prev, shortlist: undefined }));
    setSubmittedDemoRef(null);
  }

  function handleRemoveUnit(sampleId: string) {
    if (bookingContext && sampleId === bookingContext.drawingId + '/' + bookingContext.floor)
      onClearBookingContext();
    setShortlistIds((prev) => removeSampleUnitFromShortlist(prev, sampleId));
  }

  function handleSubmitEnquiry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const validation = validateDemoEnquiry(formValues, shortlistIds.length);
    if (!validation.isValid) {
      setFormErrors({
        ...validation.errors,
        shortlist: validation.shortlistError,
      });
      return;
    }

    setFormErrors({});
    const referenceCode = `LUM-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedDemoRef({
      referenceCode,
      submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      applicantName: formValues.fullName.trim(),
      draft: [
        'PNR Homes · The Lumina',
        'Private viewing request',
        formValues.fullName,
        formValues.email,
        formValues.phone,
        ...shortlistedUnits.map((u) => u.sampleLabel + ' · ' + u.title),
        bookingContext?.roomName ? byLevel(bookingContext.floor).label + ' · ' + bookingContext.roomName : '',
        formValues.notes,
      ]
        .filter(Boolean)
        .join('\n'),
      floorNote: shortlistedUnits.length + ' selected',
      roomNote: bookingContext?.roomName
        ? `${bookingContext.roomNumber} · ${bookingContext.roomName}`
        : undefined,
      unitLabels: shortlistedUnits.map((u) => u.sampleLabel + ' · ' + u.title),
    });
    setFormValues(INITIAL_FORM);
    setShortlistIds([]);
    onClearBookingContext();
  }

  return (
    <section id="booking-demo" className="scroll-mt-20 border-b border-[#231F20]/10 bg-white">
      <div className="mx-auto max-w-[1280px] px-6 py-16 lg:px-10 lg:py-20">
        {/* Clean Presentation Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#231F20]/10 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-[14px] font-semibold tracking-[0.14em] text-[#ED1C2E] uppercase">
              Private Viewing & Residence Shortlist
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#231F20] sm:text-[40px] sm:leading-[1.12] text-balance">
              Plan a viewing
            </h2>
            <p className="mt-3 text-base font-medium leading-relaxed text-[#231F20]/85 sm:text-[17px]">
              Shortlist homes and download a viewing request to share with PNR Homes. No details are sent
              online and availability is unconfirmed.
            </p>
          </div>

          {bookingContext?.drawingId && (
            <div
              data-testid="booking-room-context"
              className="flex items-center gap-2.5 border border-[#176D68]/35 bg-[#176D68]/6 px-4 py-3 text-[14px] font-semibold text-[#176D68]"
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {byLevel(bookingContext.floor).label}
                {bookingContext.roomName ? ` · ${bookingContext.roomNumber} ${bookingContext.roomName}` : ''}
              </span>
            </div>
          )}
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Configuration + Floor + Units */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="border border-[#231F20]/12 bg-[#F2EFE9]/45 p-6">
              <div className="grid gap-4 sm:grid-cols-12">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="booking-config-select"
                    className="block text-[14px] font-semibold text-[#44403C]"
                  >
                    01. Residence Configuration
                  </label>
                  <select
                    id="booking-config-select"
                    value={activeVariant.id}
                    onChange={(e) => onSelectVariantId(e.target.value)}
                    className="mt-2 min-h-[44px] w-full border border-[#231F20]/20 bg-white px-3.5 py-2 text-[16px] font-semibold text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68]"
                  >
                    {APARTMENT_VARIANTS.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.variantTitle} · {variant.bhk} · Super Built-Up{' '}
                        {formatAreaSqFt(variant.superBuiltUpSqFt)}
                      </option>
                    ))}
                  </select>
                </div>

                {floors.length > 0 && (
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="booking-floor-select"
                      className="block text-[14px] font-semibold text-[#44403C]"
                    >
                      Preferred Floor
                    </label>
                    <select
                      id="booking-floor-select"
                      value={selectedFloor}
                      onChange={(e) => onSelectFloor(e.target.value as Level)}
                      className="mt-2 min-h-[44px] w-full border border-[#231F20]/20 bg-white px-3.5 py-2 text-[16px] font-semibold text-[#231F20] tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176D68]"
                    >
                      {floors.map((fl) => (
                        <option key={fl} value={fl}>
                          Floor {fl}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[14px] font-medium text-[#44403C] tabular-nums">
                <span>RERA Carpet: {formatAreaSqFt(activeVariant.reraCarpetSqFt)}</span>
                <span>Balcony: {formatAreaSqFt(activeVariant.exclusiveBalconySqFt)}</span>
                <span>Plinth: {formatAreaSqFt(activeVariant.plinthSqFt)}</span>
              </div>
            </div>

            <div className="border border-[#231F20]/12 bg-white p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-[26px] font-bold text-[#231F20]">02. Shortlist this home</h3>
              </div>

              <div className="mt-4 divide-y divide-[#231F20]/10 border border-[#231F20]/10">
                <div className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div>
                    <strong>Floor {selectedFloor}</strong>
                    <p className="text-sm">{activeVariant.shortVariantLabel}</p>
                  </div>
                  <button
                    className="flex items-center gap-2 bg-[#231F20] px-4 py-3 text-sm text-white"
                    type="button"
                    onClick={() => (shortlistIds.includes(key) ? handleRemoveUnit(key) : handleAddUnit(key))}
                  >
                    {shortlistIds.includes(key) ? (
                      'Remove from shortlist'
                    ) : (
                      <>
                        <Plus size={16} />
                        Add to shortlist
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Shortlist Review + Viewing Request Form */}
          <div className="min-w-0 border border-[#231F20]/12 bg-[#F2EFE9]/45 p-6 lg:col-span-5">
            {submittedDemoRef ? (
              <div
                data-testid="demo-enquiry-confirmation"
                className="space-y-4 border border-[#176D68] bg-white p-6"
              >
                <div className="flex items-center gap-2 text-[#176D68]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-serif text-[26px] font-bold text-[#231F20]">
                    Viewing request prepared
                  </h3>
                </div>
                <p className="text-[16px] font-medium leading-relaxed text-[#231F20]/85">
                  Thank you, <strong>{submittedDemoRef.applicantName}</strong>. Reference{' '}
                  <strong>{submittedDemoRef.referenceCode}</strong> ({submittedDemoRef.floorNote}
                  {submittedDemoRef.roomNote ? ` · ${submittedDemoRef.roomNote}` : ''}) prepared at{' '}
                  {submittedDemoRef.submittedAt}.
                </p>
                <div className="border-y border-[#231F20]/10 py-3 text-[14px]">
                  <p className="font-semibold text-[#44403C]">Selected homes and levels</p>
                  <ul className="mt-2 space-y-1 font-medium text-[#231F20]">
                    {submittedDemoRef.unitLabels.map((label) => (
                      <li key={label}>· {label}</li>
                    ))}
                  </ul>
                </div>
                <p>
                  Your details remain on this device. Download the request to share with PNR Homes. A visit
                  still needs confirmation.
                </p>
                <a
                  className="mr-3 inline-flex bg-[#176D68] px-4 py-3 text-sm text-white"
                  download="Lumina-viewing-request.txt"
                  href={'data:text/plain;charset=utf-8,' + encodeURIComponent(submittedDemoRef.draft)}
                >
                  Download request
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedDemoRef(null)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center bg-[#231F20] px-4 py-2 text-[15px] font-semibold text-white transition-colors hover:bg-[#176D68]"
                >
                  New Viewing Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitEnquiry} noValidate className="space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-[26px] font-bold text-[#231F20]">03. Viewing Request</h3>
                    <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#176D68] tabular-nums">
                      <ClipboardList className="h-4 w-4" aria-hidden="true" />
                      <span>{shortlistedUnits.length} selected</span>
                    </span>
                  </div>

                  {shortlistedUnits.length === 0 ? (
                    <div className="mt-3 border border-dashed border-[#231F20]/25 bg-white p-4 text-[14px] font-medium text-[#44403C]">
                      Choose a residence and add a floor to your shortlist.
                    </div>
                  ) : (
                    <ul
                      aria-label="Shortlisted units"
                      className="mt-3 divide-y divide-[#231F20]/10 border border-[#231F20]/12 bg-white"
                    >
                      {shortlistedUnits.map((unit) => {
                        return (
                          <li
                            key={unit.sampleId}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[14px]"
                          >
                            <div>
                              <p className="font-semibold text-[#231F20]">{unit.sampleLabel}</p>
                              <p className="font-medium text-[#44403C]">{unit.title}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveUnit(unit.sampleId)}
                              aria-label={`Remove ${unit.sampleLabel} from shortlist`}
                              className="inline-flex h-8 w-8 items-center justify-center text-[#44403C] hover:text-[#ED1C2E]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {formErrors.shortlist && (
                    <p role="alert" className="mt-2 text-[14px] font-semibold text-[#ED1C2E]">
                      Select a home or level for your visit.
                    </p>
                  )}
                </div>

                <div className="space-y-3 border-t border-[#231F20]/10 pt-4">
                  <div>
                    <label
                      htmlFor="demo-full-name"
                      className="block text-[14px] font-semibold text-[#231F20]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="demo-full-name"
                      type="text"
                      value={formValues.fullName}
                      onChange={(e) => setFormValues((prev) => ({ ...prev, fullName: e.target.value }))}
                      placeholder="Enter your name"
                      className="mt-1 min-h-[44px] w-full border border-[#231F20]/20 bg-white px-3 py-2 text-[16px] font-medium text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176D68]"
                    />
                    {formErrors.fullName && (
                      <p role="alert" className="mt-1 text-[14px] font-medium text-[#ED1C2E]">
                        {formErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="demo-email" className="block text-[14px] font-semibold text-[#231F20]">
                      Email Address *
                    </label>
                    <input
                      id="demo-email"
                      type="email"
                      value={formValues.email}
                      onChange={(e) => setFormValues((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="name@example.com"
                      className="mt-1 min-h-[44px] w-full border border-[#231F20]/20 bg-white px-3 py-2 text-[16px] font-medium text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176D68]"
                    />
                    {formErrors.email && (
                      <p role="alert" className="mt-1 text-[14px] font-medium text-[#ED1C2E]">
                        {formErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="demo-phone" className="block text-[14px] font-semibold text-[#231F20]">
                      Contact Number *
                    </label>
                    <input
                      id="demo-phone"
                      type="tel"
                      value={formValues.phone}
                      onChange={(e) => setFormValues((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+91 98765 43210"
                      className="mt-1 min-h-[44px] w-full border border-[#231F20]/20 bg-white px-3 py-2 text-[16px] font-medium text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176D68]"
                    />
                    {formErrors.phone && (
                      <p role="alert" className="mt-1 text-[14px] font-medium text-[#ED1C2E]">
                        {formErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="demo-notes" className="block text-[14px] font-semibold text-[#231F20]">
                      Preferred Viewing Notes
                    </label>
                    <textarea
                      id="demo-notes"
                      rows={2}
                      value={formValues.notes}
                      onChange={(e) => setFormValues((prev) => ({ ...prev, notes: e.target.value }))}
                      placeholder="Preferred date or questions"
                      className="mt-1 w-full border border-[#231F20]/20 bg-white px-3 py-2 text-[16px] font-medium text-[#231F20] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#176D68]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[48px] w-full items-center justify-center bg-[#ED1C2E] px-5 py-2.5 text-[16px] font-semibold text-white transition-colors hover:bg-[#C81424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#231F20]"
                >
                  Prepare viewing request
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
