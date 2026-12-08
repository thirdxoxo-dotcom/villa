import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { VILLA_PARADISE_COLLECTIONS, VILLA_PARADISE_ID, db } from '../firebase';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';

interface TourInquirySectionProps {
  onRequireAuth: () => void;
}

export function TourInquirySection({ onRequireAuth }: TourInquirySectionProps) {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [preferredDate, setPreferredDate] = useState('2027-03-14');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const effectiveName = name || profile?.displayName || user?.displayName || '';
  const effectiveEmail = email || user?.email || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      onRequireAuth();
      return;
    }
    if (!user.emailVerified) {
      setError('Please verify your email address before sending a private tour inquiry.');
      return;
    }
    if (effectiveName.trim().length < 2 || message.trim().length < 5) {
      setError('Please provide your name and a brief description of your visit.');
      return;
    }

    const inquiryId = `${VILLA_PARADISE_ID}-inq-${Date.now()}`;
    const path = `${VILLA_PARADISE_COLLECTIONS.inquiries}/${inquiryId}`;
    setSubmitting(true);

    try {
      await setDoc(doc(db, VILLA_PARADISE_COLLECTIONS.inquiries, inquiryId), {
        venueId: VILLA_PARADISE_ID,
        userId: user.uid,
        name: effectiveName.trim().slice(0, 100),
        email: effectiveEmail.trim().slice(0, 160),
        phone: phone.trim().slice(0, 40),
        preferredDate,
        message: message.trim().slice(0, 1200),
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmittedId(inquiryId);
      setMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="villa-paradise-inquiry" className="py-20 border-t border-[#E4E1D8] bg-[#F3F1EC]/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs font-medium text-[#1B4D3E]">Private Tours &amp; Concierge</p>
          <h2 className="font-display text-4xl font-semibold text-[#141817] text-balance leading-tight">
            Walk the limestone grounds before you reserve
          </h2>
          <p className="text-base text-[#4A524F] leading-relaxed">
            Private site walkthroughs are hosted Tuesday through Sunday with our estate director.
            Review acoustics, catering logistics, and sunset sightlines in person.
          </p>
          <div className="pt-4 border-t border-[#E4E1D8] space-y-2 text-sm text-[#4A524F]">
            <div className="flex justify-between">
              <span>Estate Hours</span>
              <span className="font-mono text-[#141817]">09:00 — 20:00</span>
            </div>
            <div className="flex justify-between">
              <span>Concierge Desk</span>
              <span className="font-mono text-[#141817]">concierge@villaparadise.estate</span>
            </div>
            <div className="flex justify-between">
              <span>Database Namespace</span>
              <span className="font-mono text-[#141817]">villa-paradise</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E4E1D8] rounded-xl p-6 sm:p-8">
          {submittedId ? (
            <div className="py-6 space-y-4">
              <CheckCircle2 className="w-8 h-8 text-[#1B4D3E]" strokeWidth={1.5} />
              <h3 className="font-display text-2xl font-semibold text-[#141817]">
                Private tour request received
              </h3>
              <p className="text-sm text-[#4A524F]">
                Our concierge team has logged your inquiry (<span className="font-mono">{submittedId}</span>)
                and will confirm your arrival window shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId(null)}
                className="px-4 py-2 border border-[#D4CFC3] text-xs font-medium text-[#141817] rounded-lg hover:bg-[#F3F1EC] cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E4E1D8]">
                <h3 className="font-display text-2xl font-semibold text-[#141817]">
                  Schedule a Private Walkthrough
                </h3>
                {!user && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="text-xs font-medium text-[#1B4D3E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign in to send
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={effectiveName}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Claire Beaumont"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">Email</label>
                  <input
                    type="email"
                    required
                    maxLength={160}
                    value={effectiveEmail}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="claire@example.com"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    maxLength={40}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 019 8840"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A524F] mb-1">
                    Preferred Tour Date
                  </label>
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A524F] mb-1">
                  Event Overview &amp; Questions
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  maxLength={1200}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your event vision, preferred spaces, or catering questions..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>

              {error && (
                <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/70 border border-[#DC2626]/30 px-3 py-2 rounded-lg">
                  {error}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Sending...'
                    : user
                      ? 'Request Private Tour'
                      : 'Sign In & Request Tour'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
