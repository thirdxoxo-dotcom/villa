import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { VILLA_PARADISE_COLLECTIONS, VILLA_PARADISE_ID, db } from '../firebase';
import { VILLA_PARADISE_PACKAGES, calculateEstimatedTotal } from '../data/defaultSpaces';
import { EventType, PackageTier, VillaParadiseSpace } from '../types/villaParadise';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';

interface BookingModalProps {
  isOpen: boolean;
  spaces: VillaParadiseSpace[];
  firestoreSpaceIds: Set<string>;
  initialSpaceId?: string;
  initialTier?: PackageTier;
  onClose: () => void;
  onRequireAuth: () => void;
  onSeedSpacesAsAdmin: () => Promise<void>;
  onBookingCreated: () => void;
}

const EVENT_TYPES: EventType[] = [
  'Wedding',
  'Gala Dinner',
  'Corporate Retreat',
  'Private Celebration',
  'Editorial Shoot',
];

export function BookingModal({
  isOpen,
  spaces,
  firestoreSpaceIds,
  initialSpaceId,
  initialTier = 'Signature',
  onClose,
  onRequireAuth,
  onSeedSpacesAsAdmin,
  onBookingCreated,
}: BookingModalProps) {
  const { user, profile, isAdmin } = useAuth();
  const [spaceId, setSpaceId] = useState(initialSpaceId || spaces[0]?.id || '');
  const [eventType, setEventType] = useState<EventType>('Wedding');
  const [eventDate, setEventDate] = useState('2027-06-18');
  const [guestCount, setGuestCount] = useState(120);
  const [packageTier, setPackageTier] = useState<PackageTier>(initialTier);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSpaceId(initialSpaceId || spaces[0]?.id || '');
      setPackageTier(initialTier);
      setGuestName(profile?.displayName || user?.displayName || '');
      setGuestEmail(user?.email || '');
      setError(null);
      setCreatedId(null);
    }
  }, [isOpen, initialSpaceId, initialTier, spaces, profile, user]);

  if (!isOpen) return null;

  const selectedSpace = spaces.find((s) => s.id === spaceId) || spaces[0];
  const spaceExistsInDb = selectedSpace ? firestoreSpaceIds.has(selectedSpace.id) : false;
  const estimatedTotalUsd = selectedSpace
    ? calculateEstimatedTotal(selectedSpace.baseRateUsd, packageTier)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      onRequireAuth();
      return;
    }
    if (!user.emailVerified) {
      setError('Please verify your email address before submitting a reservation request.');
      return;
    }
    if (!selectedSpace) {
      setError('Please select a Villa Paradise space.');
      return;
    }
    if (!spaceExistsInDb) {
      setError(
        'This space has not been published to the live database yet. An administrator must initialize the Villa Paradise catalog first.',
      );
      return;
    }
    if (guestName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (guestCount < 1 || guestCount > selectedSpace.capacityCocktail) {
      setError(
        `Guest count must be between 1 and ${selectedSpace.capacityCocktail} for ${selectedSpace.name}.`,
      );
      return;
    }

    const bookingId = `${VILLA_PARADISE_ID}-bk-${Date.now()}`;
    const bookingPath = `${VILLA_PARADISE_COLLECTIONS.bookings}/${bookingId}`;
    setSubmitting(true);

    try {
      await setDoc(doc(db, VILLA_PARADISE_COLLECTIONS.bookings, bookingId), {
        venueId: VILLA_PARADISE_ID,
        spaceId: selectedSpace.id,
        spaceName: selectedSpace.name.slice(0, 80),
        userId: user.uid,
        guestName: guestName.trim().slice(0, 100),
        guestEmail: guestEmail.trim().slice(0, 160),
        eventType,
        eventDate,
        guestCount: Math.round(guestCount),
        packageTier,
        estimatedTotalUsd,
        notes: notes.trim().slice(0, 1000),
        adminNotes: '',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCreatedId(bookingId);
      onBookingCreated();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, bookingPath);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="villa-paradise-booking-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="villa-paradise-booking-title"
    >
      <div className="bg-white border border-[#E4E1D8] rounded-xl w-full max-w-2xl p-6 sm:p-8 relative my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking modal"
          className="absolute top-5 right-5 p-2 text-[#4A524F] hover:text-[#141817] rounded-lg hover:bg-[#F3F1EC] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {createdId ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-11 h-11 text-[#1B4D3E] mx-auto" strokeWidth={1.5} />
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#1B4D3E]">Reservation Request Logged</p>
              <h2 className="font-display text-3xl font-semibold text-[#141817]">
                Thank you, {guestName}
              </h2>
              <p className="text-sm text-[#4A524F] max-w-md mx-auto">
                Your provisional hold for <strong>{selectedSpace?.name}</strong> on{' '}
                <span className="font-mono">{eventDate}</span> is saved in{' '}
                <span className="font-mono">villa-paradise</span>.
              </p>
            </div>
            <div className="inline-block px-4 py-2 bg-[#F3F1EC] border border-[#E4E1D8] rounded-lg text-xs font-mono text-[#141817]">
              Booking ID: {createdId}
            </div>
            <div className="pt-3 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#1B4D3E] text-white text-sm font-medium rounded-lg hover:bg-[#133A2E] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1.5 mb-6">
              <p className="text-xs font-medium text-[#1B4D3E]">Villa Paradise Concierge</p>
              <h2
                id="villa-paradise-booking-title"
                className="font-display text-3xl font-semibold text-[#141817]"
              >
                Request an Event Date
              </h2>
              <p className="text-sm text-[#4A524F]">
                Submit a provisional booking request. Our estate team confirms dates within 24 hours.
              </p>
            </div>

            {!user && (
              <div className="mb-5 p-4 bg-[#F3F1EC] border border-[#E4E1D8] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#4A524F]">
                  Sign in or create an account so your booking request is securely linked to your portal.
                </p>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg hover:bg-[#133A2E] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Log In / Sign Up
                </button>
              </div>
            )}

            {user && !spaceExistsInDb && (
              <div className="mb-5 p-4 bg-[#FEF3C7]/60 border border-[#F59E0B]/40 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#78350F]">
                  {isAdmin
                    ? 'The Villa Paradise space catalog is not yet published in Firestore. Publish default spaces to enable bookings.'
                    : 'Space catalog initialization is pending by an administrator.'}
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={async () => {
                      setSeeding(true);
                      try {
                        await onSeedSpacesAsAdmin();
                      } finally {
                        setSeeding(false);
                      }
                    }}
                    className="px-3.5 py-2 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg hover:bg-[#133A2E] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? 'Publishing...' : 'Publish Spaces Now'}
                  </button>
                )}
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Architectural Space
                  </label>
                  <select
                    value={spaceId}
                    onChange={(e) => setSpaceId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  >
                    {spaces.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (up to {s.capacityCocktail})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">Event Type</label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as EventType)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  >
                    {EVENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Estimated Guests
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={selectedSpace?.capacityCocktail ?? 3000}
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Package Tier
                  </label>
                  <select
                    value={packageTier}
                    onChange={(e) => setPackageTier(e.target.value as PackageTier)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  >
                    {VILLA_PARADISE_PACKAGES.map((pkg) => (
                      <option key={pkg.tier} value={pkg.tier}>
                        {pkg.tier}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Primary Contact Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A524F] mb-1">
                  Event Notes &amp; Production Requirements
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share preferred ceremony timing, catering style, or floral staging notes..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>

              <div className="p-4 bg-[#F3F1EC] border border-[#E4E1D8] rounded-lg flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#4A524F]">Estimated Estate Rate ({packageTier})</p>
                  <p className="text-xs text-[#6B726E] mt-0.5">
                    Includes venue exclusivity &amp; core hospitality crew
                  </p>
                </div>
                <p className="text-xl font-semibold font-mono tabular-nums text-[#141817]">
                  ${estimatedTotalUsd.toLocaleString()}
                </p>
              </div>

              {error && (
                <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/70 border border-[#DC2626]/30 px-3 py-2.5 rounded-lg">
                  {error}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 border border-[#D4CFC3] bg-white text-sm font-medium text-[#141817] rounded-lg hover:bg-[#F3F1EC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !user || !spaceExistsInDb}
                  className="px-5 py-2.5 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Booking Request'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
