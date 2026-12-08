import { Calendar, LogOut, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { VILLA_PARADISE_COLLECTIONS, db } from '../firebase';
import { VillaParadiseBooking, VillaParadiseInquiry } from '../types/villaParadise';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';

interface GuestPortalSectionProps {
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  onOpenBooking: () => void;
  onOpenAdmin: () => void;
  refreshTrigger: number;
}

const STATUS_LABELS: Record<string, { label: string; tone: string }> = {
  pending: { label: 'Pending Review', tone: 'text-[#92400E]' },
  confirmed: { label: 'Confirmed', tone: 'text-[#166534]' },
  completed: { label: 'Completed', tone: 'text-[#1E3A8A]' },
  cancelled: { label: 'Cancelled', tone: 'text-[#991B1B]' },
  new: { label: 'New Inquiry', tone: 'text-[#92400E]' },
  reviewed: { label: 'Reviewed', tone: 'text-[#1E3A8A]' },
  scheduled: { label: 'Tour Scheduled', tone: 'text-[#166534]' },
  archived: { label: 'Archived', tone: 'text-[#4A524F]' },
};

export function GuestPortalSection({
  onOpenAuth,
  onOpenBooking,
  onOpenAdmin,
  refreshTrigger,
}: GuestPortalSectionProps) {
  const { authReady, user, profile, isAdmin, logout, resendVerification, refreshAuthUser } =
    useAuth();
  const [bookings, setBookings] = useState<VillaParadiseBooking[]>([]);
  const [inquiries, setInquiries] = useState<VillaParadiseInquiry[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadGuestRecords = useCallback(async () => {
    if (!authReady || !user) return;
    setLoading(true);
    try {
      const bQuery = query(
        collection(db, VILLA_PARADISE_COLLECTIONS.bookings),
        where('userId', '==', user.uid),
        limit(50),
      );
      const bSnap = await getDocs(bQuery);
      const bList = bSnap.docs.map(
        (d) => ({ id: d.id, ...d.data() }) as VillaParadiseBooking,
      );
      bList.sort((a, b) => (b.eventDate > a.eventDate ? 1 : -1));
      setBookings(bList);

      const iQuery = query(
        collection(db, VILLA_PARADISE_COLLECTIONS.inquiries),
        where('userId', '==', user.uid),
        limit(30),
      );
      const iSnap = await getDocs(iQuery);
      setInquiries(iSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as VillaParadiseInquiry));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, VILLA_PARADISE_COLLECTIONS.bookings);
    } finally {
      setLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadGuestRecords();
  }, [loadGuestRecords, refreshTrigger]);

  const handleCancelPending = async (bookingId: string) => {
    const path = `${VILLA_PARADISE_COLLECTIONS.bookings}/${bookingId}`;
    setCancellingId(bookingId);
    try {
      await updateDoc(doc(db, VILLA_PARADISE_COLLECTIONS.bookings, bookingId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      await loadGuestRecords();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setCancellingId(null);
    }
  };

  if (!user) {
    return (
      <section id="villa-paradise-portal" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-white border border-[#E4E1D8] rounded-xl p-8 sm:p-12 text-center space-y-5">
          <p className="text-xs font-medium text-[#1B4D3E]">Villa Paradise Client Portal</p>
          <h1 className="font-display text-4xl font-semibold text-[#141817]">
            Sign in to view your event reservations
          </h1>
          <p className="text-sm text-[#4A524F] max-w-md mx-auto leading-relaxed">
            Access your provisional holds, track concierge confirmations, or submit new event
            requests for Villa Paradise.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-5 py-2.5 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="px-5 py-2.5 border border-[#D4CFC3] bg-white hover:bg-[#F3F1EC] text-[#141817] text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="villa-paradise-portal" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Account Summary Header */}
      <div className="bg-white border border-[#E4E1D8] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#1B4D3E]">Guest Portal · {user.email}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141817]">
            Welcome, {profile?.displayName || user.displayName || 'Guest'}
          </h1>
          <p className="text-xs text-[#4A524F] font-mono">
            Account ID: {user.uid} · Database: villa-paradise
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 border border-[#1B4D3E] text-[#1B4D3E] hover:bg-[#1B4D3E]/5 text-xs font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Open Admin Panel</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBooking}
            className="px-4 py-2 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-xs font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>New Reservation</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-4 py-2 border border-[#D4CFC3] bg-white hover:bg-[#F3F1EC] text-[#141817] text-xs font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="p-4 bg-[#FEF3C7]/60 border border-[#F59E0B]/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#78350F]">
            Your email address is not verified yet. Please verify your email to submit or modify
            bookings.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAuthUser()}
              className="px-3.5 py-2 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Refresh Verification
            </button>
            <button
              type="button"
              onClick={() => void resendVerification()}
              className="px-3.5 py-2 border border-[#D4CFC3] bg-white text-xs font-medium text-[#141817] rounded-lg cursor-pointer"
            >
              Resend Email
            </button>
          </div>
        </div>
      )}

      {/* Bookings Table */}
      <div className="bg-white border border-[#E4E1D8] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E4E1D8] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#141817]">Your Reservations</h2>
            <p className="text-xs text-[#4A524F]">
              Provisional and confirmed event dates at Villa Paradise
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#4A524F]">
            {bookings.length} {bookings.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-10 bg-[#F3F1EC] rounded-md animate-pulse" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#4A524F]">You have no reservations yet.</p>
            <button
              type="button"
              onClick={onOpenBooking}
              className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg hover:bg-[#133A2E] cursor-pointer"
            >
              Request First Event Date
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E1D8] bg-[#FAF9F6] text-xs font-medium text-[#4A524F]">
                  <th className="py-3 px-6">Booking ID</th>
                  <th className="py-3 px-4">Space</th>
                  <th className="py-3 px-4">Event Date</th>
                  <th className="py-3 px-4">Tier &amp; Type</th>
                  <th className="py-3 px-4 text-right">Guests</th>
                  <th className="py-3 px-4 text-right">Estimate</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E1D8] text-sm">
                {bookings.map((b) => {
                  const statusMeta = STATUS_LABELS[b.status] || {
                    label: b.status,
                    tone: 'text-[#4A524F]',
                  };
                  return (
                    <tr key={b.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3.5 px-6 font-mono text-xs text-[#4A524F]">{b.id}</td>
                      <td className="py-3.5 px-4 font-medium text-[#141817]">
                        <div>{b.spaceName}</div>
                        {b.adminNotes && (
                          <div className="text-xs text-[#4A524F] mt-0.5">
                            Concierge: {b.adminNotes}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#141817]">
                        {b.eventDate}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A524F]">
                        {b.packageTier} · {b.eventType}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#141817]">
                        {b.guestCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#141817]">
                        ${b.estimatedTotalUsd.toLocaleString()}
                      </td>
                      <td className={`py-3.5 px-4 text-xs font-semibold ${statusMeta.tone}`}>
                        {statusMeta.label}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {b.status === 'pending' && user.emailVerified ? (
                          <button
                            type="button"
                            disabled={cancellingId === b.id}
                            onClick={() => void handleCancelPending(b.id)}
                            className="text-xs font-medium text-[#991B1B] hover:underline cursor-pointer disabled:opacity-50"
                          >
                            {cancellingId === b.id ? 'Cancelling...' : 'Cancel Request'}
                          </button>
                        ) : (
                          <span className="text-xs text-[#6B726E]">Locked</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Private Tour Inquiries */}
      <div className="bg-white border border-[#E4E1D8] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E4E1D8] flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-[#141817]">Tour Inquiries</h2>
          <span className="text-xs font-mono tabular-nums text-[#4A524F]">
            {inquiries.length} {inquiries.length === 1 ? 'inquiry' : 'inquiries'}
          </span>
        </div>
        {inquiries.length === 0 ? (
          <p className="p-6 text-sm text-[#4A524F]">No private tour inquiries submitted yet.</p>
        ) : (
          <div className="divide-y divide-[#E4E1D8]">
            {inquiries.map((inq) => {
              const statusMeta = STATUS_LABELS[inq.status] || {
                label: inq.status,
                tone: 'text-[#4A524F]',
              };
              return (
                <div
                  key={inq.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#4A524F]">
                      <span className="font-mono">{inq.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{inq.preferredDate}</span>
                    </div>
                    <p className="text-sm text-[#141817]">{inq.message}</p>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${statusMeta.tone}`}>
                    {statusMeta.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
