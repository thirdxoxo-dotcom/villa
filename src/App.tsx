import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { BookingModal } from './components/BookingModal';
import { GuestPortalSection } from './components/GuestPortalSection';
import { ActiveView, Navbar } from './components/Navbar';
import { ShowcaseSections } from './components/ShowcaseSections';
import { TourInquirySection } from './components/TourInquirySection';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DEFAULT_VILLA_PARADISE_SPACES } from './data/defaultSpaces';
import {
  FIREBASE_DB_ID,
  VILLA_PARADISE_COLLECTIONS,
  VILLA_PARADISE_ID,
  db,
} from './firebase';
import { PackageTier, VillaParadiseSpace } from './types/villaParadise';
import { OperationType, handleFirestoreError } from './utils/firestoreErrors';

function VillaParadiseApp() {
  const { isAdmin } = useAuth();
  const [activeView, setActiveView] = useState<ActiveView>('showcase');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingSpaceId, setBookingSpaceId] = useState<string | undefined>(undefined);
  const [bookingTier, setBookingTier] = useState<PackageTier>('Signature');
  const [portalRefreshTick, setPortalRefreshTick] = useState(0);

  const [firestoreSpaces, setFirestoreSpaces] = useState<VillaParadiseSpace[]>([]);
  const [spacesLoaded, setSpacesLoaded] = useState(false);

  const loadPublishedSpaces = useCallback(async () => {
    try {
      const q = query(
        collection(db, VILLA_PARADISE_COLLECTIONS.spaces),
        where('published', '==', true),
        limit(20),
      );
      const snap = await getDocs(q);
      const items = snap.docs.map(
        (d) => ({ id: d.id, ...d.data() }) as VillaParadiseSpace,
      );
      setFirestoreSpaces(items);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, VILLA_PARADISE_COLLECTIONS.spaces);
    } finally {
      setSpacesLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadPublishedSpaces();
  }, [loadPublishedSpaces]);

  const seedDefaultSpaces = useCallback(async () => {
    for (const space of DEFAULT_VILLA_PARADISE_SPACES) {
      const path = `${VILLA_PARADISE_COLLECTIONS.spaces}/${space.id}`;
      try {
        await setDoc(doc(db, VILLA_PARADISE_COLLECTIONS.spaces, space.id), {
          venueId: VILLA_PARADISE_ID,
          slug: space.slug,
          name: space.name,
          category: space.category,
          tagline: space.tagline,
          description: space.description,
          capacitySeated: space.capacitySeated,
          capacityCocktail: space.capacityCocktail,
          areaSqm: space.areaSqm,
          baseRateUsd: space.baseRateUsd,
          imageUrl: space.imageUrl,
          amenities: space.amenities,
          published: space.published,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    }
    await loadPublishedSpaces();
  }, [loadPublishedSpaces]);

  const usingFallbackPreview = spacesLoaded && firestoreSpaces.length === 0;

  const displaySpaces: VillaParadiseSpace[] = useMemo(() => {
    if (firestoreSpaces.length > 0) return firestoreSpaces;
    return DEFAULT_VILLA_PARADISE_SPACES;
  }, [firestoreSpaces]);

  const firestoreSpaceIds = useMemo(
    () => new Set(firestoreSpaces.map((s) => s.id)),
    [firestoreSpaces],
  );

  const handleNavigate = (view: ActiveView, anchorId?: string) => {
    setActiveView(view);
    if (view === 'showcase' && anchorId) {
      requestAnimationFrame(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openAuth = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const openBooking = (spaceId?: string, tier: PackageTier = 'Signature') => {
    setBookingSpaceId(spaceId || displaySpaces[0]?.id);
    setBookingTier(tier);
    setBookingModalOpen(true);
  };

  return (
    <div id="villa-paradise-root" className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#141817]">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenAuth={openAuth}
        onOpenBooking={() => openBooking()}
      />

      <main className="flex-1">
        {activeView === 'showcase' && (
          <>
            <ShowcaseSections
              spaces={displaySpaces}
              usingFallbackPreview={usingFallbackPreview}
              isAdmin={isAdmin}
              onSeedSpaces={seedDefaultSpaces}
              onSelectSpaceToBook={(id) => openBooking(id, 'Signature')}
              onSelectTierToBook={(tier) => openBooking(displaySpaces[0]?.id, tier)}
              onScrollToSpaces={() =>
                document
                  .getElementById('villa-paradise-spaces')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
            />
            <TourInquirySection onRequireAuth={() => openAuth('login')} />
          </>
        )}

        {activeView === 'portal' && (
          <GuestPortalSection
            onOpenAuth={openAuth}
            onOpenBooking={() => openBooking()}
            onOpenAdmin={() => setActiveView('admin')}
            refreshTrigger={portalRefreshTick}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanel
            onOpenAuth={openAuth}
            onSeedDefaultSpaces={seedDefaultSpaces}
            onSpacesMutated={loadPublishedSpaces}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer
        id="villa-paradise-footer"
        className="border-t border-[#E4E1D8] bg-[#FAF9F6] py-10 text-xs text-[#4A524F]"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-display text-lg font-semibold text-[#141817]">Villa Paradise</p>
            <p>
              Private Coastal Event Estate · Database ID:{' '}
              <span className="font-mono text-[#141817]">{FIREBASE_DB_ID}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('showcase', 'villa-paradise-spaces')}
              className="hover:text-[#141817] cursor-pointer"
            >
              Spaces
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('portal')}
              className="hover:text-[#141817] cursor-pointer"
            >
              My Bookings
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="hover:text-[#141817] cursor-pointer"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="hover:text-[#141817] cursor-pointer"
            >
              Admin Panel
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
      />

      <BookingModal
        isOpen={bookingModalOpen}
        spaces={displaySpaces}
        firestoreSpaceIds={firestoreSpaceIds}
        initialSpaceId={bookingSpaceId}
        initialTier={bookingTier}
        onClose={() => setBookingModalOpen(false)}
        onRequireAuth={() => {
          setBookingModalOpen(false);
          openAuth('login');
        }}
        onSeedSpacesAsAdmin={seedDefaultSpaces}
        onBookingCreated={() => setPortalRefreshTick((n) => n + 1)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <VillaParadiseApp />
    </AuthProvider>
  );
}
