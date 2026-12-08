import React, { useState } from 'react';
import { MailCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'signup';
  onClose: () => void;
}

export function AuthModal({ isOpen, initialMode = 'login', onClose }: AuthModalProps) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, user, resendVerification, refreshAuthUser } =
    useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showEmailProviderGuide, setShowEmailProviderGuide] = useState(false);

  if (!isOpen) return null;

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/operation-not-allowed') {
      setShowEmailProviderGuide(true);
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Use Google Sign-In below or enable Email/Password in Firebase Authentication.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Switch to Log In instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password should be at least 6 characters.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in popup was closed before completing.';
    }
    return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  };

  const handleGoogle = async () => {
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setShowEmailProviderGuide(false);

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && displayName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        onClose();
      } else {
        const res = await signUpWithEmail(displayName, email, password, phone);
        if (res.needsVerification) {
          setInfoMsg(
            'Account created. A verification link was sent to your email—verify your address before submitting bookings.',
          );
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="villa-paradise-auth-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="villa-paradise-auth-title"
    >
      <div className="bg-white border border-[#E4E1D8] rounded-xl w-full max-w-md p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-5 right-5 p-2 text-[#4A524F] hover:text-[#141817] rounded-lg hover:bg-[#F3F1EC] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1.5 mb-6">
          <p className="text-xs font-medium text-[#1B4D3E]">Villa Paradise Account</p>
          <h2 id="villa-paradise-auth-title" className="font-display text-3xl font-semibold text-[#141817]">
            {mode === 'login' ? 'Sign in to your portal' : 'Create your guest account'}
          </h2>
          <p className="text-sm text-[#4A524F]">
            Manage private event bookings, schedule site tours, or access concierge administration.
          </p>
        </div>

        {/* Segmented Auth Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F1EC] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#141817] shadow-xs'
                : 'text-[#4A524F] hover:text-[#141817]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-[#141817] shadow-xs'
                : 'text-[#4A524F] hover:text-[#141817]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Unverified Email Banner */}
        {user && !user.emailVerified && (
          <div className="mb-5 p-4 bg-[#FEF3C7]/60 border border-[#F59E0B]/40 rounded-lg space-y-2.5">
            <div className="flex items-start gap-2.5 text-xs text-[#78350F]">
              <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Your email (<strong>{user.email}</strong>) is awaiting verification. Check your inbox and click verify, then refresh status.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await refreshAuthUser();
                  onClose();
                }}
                className="px-3 py-1.5 bg-[#1B4D3E] text-white text-xs font-medium rounded-md hover:bg-[#133A2E] cursor-pointer"
              >
                I Verified My Email
              </button>
              <button
                type="button"
                onClick={() => void resendVerification()}
                className="px-3 py-1.5 border border-[#E4E1D8] bg-white text-xs font-medium text-[#141817] rounded-md hover:bg-[#F3F1EC] cursor-pointer"
              >
                Resend Link
              </button>
            </div>
          </div>
        )}

        {/* Google Sign-In */}
        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={submitting}
          className="w-full py-2.5 px-4 border border-[#D4CFC3] bg-white hover:bg-[#F3F1EC] text-[#141817] text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[#6B726E]">
          <div className="h-px flex-1 bg-[#E4E1D8]" />
          <span>or use email</span>
          <div className="h-px flex-1 bg-[#E4E1D8]" />
        </div>

        <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-4">
          {mode === 'signup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4A524F] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Elena Rossi"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A524F] mb-1">Phone (Optional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 234 5678"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4A524F] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A524F] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
            />
          </div>

          {error && (
            <div className="p-3 bg-[#FEE2E2]/70 border border-[#DC2626]/30 rounded-lg text-xs text-[#991B1B] space-y-2">
              <p>{error}</p>
              {showEmailProviderGuide && (
                <ol className="list-decimal list-inside space-y-1 text-[#7F1D1D]">
                  <li>Open Firebase Console for your project.</li>
                  <li>Go to Authentication &rarr; Sign-in method &rarr; Add new provider.</li>
                  <li>Enable Email/Password and click Save.</li>
                </ol>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 bg-[#ECFDF5] border border-[#16A34A]/30 rounded-lg text-xs text-[#166534]">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Log In to Villa Paradise'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
