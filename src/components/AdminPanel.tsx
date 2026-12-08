import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import {
  FIREBASE_DB_ID,
  FIREBASE_PROJECT_ID,
  VILLA_PARADISE_COLLECTIONS,
  VILLA_PARADISE_ID,
  db,
} from '../firebase';
import { VILLA_PARADISE_IMAGE_GALLERY } from '../data/defaultSpaces';
import {
  BookingStatus,
  InquiryStatus,
  SpaceCategory,
  VillaParadiseAdmin,
  VillaParadiseBooking,
  VillaParadiseInquiry,
  VillaParadiseSpace,
  VillaParadiseUser,
} from '../types/villaParadise';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';
import { SpaceImage } from './SpaceImage';

type AdminTab = 'bookings' | 'spaces' | 'inquiries' | 'access';

interface AdminPanelProps {
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  onSeedDefaultSpaces: () => Promise<void>;
  onSpacesMutated: () => Promise<void>;
}

const BOOKING_STATUS_TONES: Record<BookingStatus, string> = {
  pending: 'text-[#92400E] bg-[#FEF3C7]/60',
  confirmed: 'text-[#166534] bg-[#DCFCE7]/70',
  completed: 'text-[#1E3A8A] bg-[#DBEAFE]/70',
  cancelled: 'text-[#991B1B] bg-[#FEE2E2]/70',
};

const INQUIRY_STATUS_TONES: Record<InquiryStatus, string> = {
  new: 'text-[#92400E] bg-[#FEF3C7]/60',
  reviewed: 'text-[#1E3A8A] bg-[#DBEAFE]/70',
  scheduled: 'text-[#166534] bg-[#DCFCE7]/70',
  archived: 'text-[#4A524F] bg-[#F3F1EC]',
};

export function AdminPanel({
  onOpenAuth,
  onSeedDefaultSpaces,
  onSpacesMutated,
}: AdminPanelProps) {
  const { authReady, user, isAdmin, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [loading, setLoading] = useState(false);

  const [bookings, setBookings] = useState<VillaParadiseBooking[]>([]);
  const [spaces, setSpaces] = useState<VillaParadiseSpace[]>([]);
  const [inquiries, setInquiries] = useState<VillaParadiseInquiry[]>([]);
  const [users, setUsers] = useState<VillaParadiseUser[]>([]);
  const [admins, setAdmins] = useState<VillaParadiseAdmin[]>([]);

  // Bookings filters & notes editing
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingStatus>('all');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  // Inquiry filter
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');

  // Space editor modal/drawer state
  const [spaceEditorOpen, setSpaceEditorOpen] = useState(false);
  const [editingSpaceId, setEditingSpaceId] = useState<string | null>(null);
  const [spaceName, setSpaceName] = useState('');
  const [spaceSlug, setSpaceSlug] = useState('villa-paradise-');
  const [spaceCategory, setSpaceCategory] = useState<SpaceCategory>('Pavilion');
  const [spaceTagline, setSpaceTagline] = useState('');
  const [spaceDesc, setSpaceDesc] = useState('');
  const [spaceSeated, setSpaceSeated] = useState(120);
  const [spaceCocktail, setSpaceCocktail] = useState(180);
  const [spaceArea, setSpaceArea] = useState(400);
  const [spaceRate, setSpaceRate] = useState(12000);
  const [spaceImage, setSpaceImage] = useState<string>(VILLA_PARADISE_IMAGE_GALLERY[0].url);
  const [spaceAmenities, setSpaceAmenities] = useState('Travertine Terrace, Private Kitchen');
  const [spacePublished, setSpacePublished] = useState(true);
  const [spaceFormError, setSpaceFormError] = useState<string | null>(null);
  const [savingSpace, setSavingSpace] = useState(false);

  // Admin grant form
  const [grantUid, setGrantUid] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantError, setGrantError] = useState<string | null>(null);

  const loadAllAdminData = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoading(true);
    try {
      const [bSnap, sSnap, iSnap, uSnap, aSnap] = await Promise.all([
        getDocs(query(collection(db, VILLA_PARADISE_COLLECTIONS.bookings), limit(100))),
        getDocs(query(collection(db, VILLA_PARADISE_COLLECTIONS.spaces), limit(50))),
        getDocs(query(collection(db, VILLA_PARADISE_COLLECTIONS.inquiries), limit(100))),
        getDocs(query(collection(db, VILLA_PARADISE_COLLECTIONS.users), limit(100))),
        getDocs(query(collection(db, VILLA_PARADISE_COLLECTIONS.admins), limit(50))),
      ]);

      const bList = bSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as VillaParadiseBooking);
      bList.sort((a, b) => (b.eventDate > a.eventDate ? 1 : -1));
      setBookings(bList);

      setSpaces(sSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as VillaParadiseSpace));
      setInquiries(iSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as VillaParadiseInquiry));
      setUsers(uSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as VillaParadiseUser));
      setAdmins(aSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as VillaParadiseAdmin));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'villa-paradise-admin-bundle');
    } finally {
      setLoading(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  const kpis = useMemo(() => {
    const pendingCount = bookings.filter((b) => b.status === 'pending').length;
    const confirmedRevenue = bookings
      .filter((b) => b.status === 'confirmed' || b.status === 'completed')
      .reduce((sum, b) => sum + b.estimatedTotalUsd, 0);
    const openInquiries = inquiries.filter((i) => i.status === 'new').length;
    return {
      totalBookings: bookings.length,
      pendingCount,
      confirmedRevenue,
      publishedSpaces: spaces.filter((s) => s.published).length,
      openInquiries,
    };
  }, [bookings, spaces, inquiries]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      const statusOk = bookingStatusFilter === 'all' || b.status === bookingStatusFilter;
      const searchOk =
        !q ||
        b.id.toLowerCase().includes(q) ||
        b.guestName.toLowerCase().includes(q) ||
        b.guestEmail.toLowerCase().includes(q) ||
        b.spaceName.toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((i) => inquiryFilter === 'all' || i.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  if (!user) {
    return (
      <section id="villa-paradise-admin" className="max-w-3xl mx-auto px-4 py-20">
        <div className="bg-white border border-[#E4E1D8] rounded-xl p-8 sm:p-12 text-center space-y-4">
          <p className="text-xs font-medium text-[#1B4D3E]">Villa Paradise Administration</p>
          <h1 className="font-display text-4xl font-semibold text-[#141817]">
            Administrator Sign-In Required
          </h1>
          <p className="text-sm text-[#4A524F]">
            Sign in with an authorized Villa Paradise administrator account to manage spaces,
            approve reservations, and review concierge inquiries.
          </p>
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="px-5 py-2.5 bg-[#1B4D3E] text-white text-sm font-medium rounded-lg hover:bg-[#133A2E] cursor-pointer"
          >
            Log In
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section id="villa-paradise-admin" className="max-w-3xl mx-auto px-4 py-20">
        <div className="bg-white border border-[#E4E1D8] rounded-xl p-8 sm:p-12 text-center space-y-4">
          <p className="text-xs font-medium text-[#991B1B]">Access Restricted</p>
          <h1 className="font-display text-4xl font-semibold text-[#141817]">
            Admin privileges required
          </h1>
          <p className="text-sm text-[#4A524F]">
            Signed in as <span className="font-mono">{user.email}</span>. Your account is currently
            registered as a guest. Ask an existing Villa Paradise administrator to grant access to
            UID <span className="font-mono">{user.uid}</span>.
          </p>
        </div>
      </section>
    );
  }

  const updateBookingStatus = async (bookingId: string, status: BookingStatus) => {
    const path = `${VILLA_PARADISE_COLLECTIONS.bookings}/${bookingId}`;
    try {
      await updateDoc(doc(db, VILLA_PARADISE_COLLECTIONS.bookings, bookingId), {
        status,
        updatedAt: serverTimestamp(),
      });
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const saveAdminNotes = async (bookingId: string) => {
    const path = `${VILLA_PARADISE_COLLECTIONS.bookings}/${bookingId}`;
    try {
      await updateDoc(doc(db, VILLA_PARADISE_COLLECTIONS.bookings, bookingId), {
        adminNotes: notesDraft.trim().slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      setEditingNotesId(null);
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const removeBooking = async (bookingId: string) => {
    const path = `${VILLA_PARADISE_COLLECTIONS.bookings}/${bookingId}`;
    try {
      await deleteDoc(doc(db, VILLA_PARADISE_COLLECTIONS.bookings, bookingId));
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const openNewSpaceEditor = () => {
    setEditingSpaceId(null);
    setSpaceName('');
    setSpaceSlug('villa-paradise-');
    setSpaceCategory('Pavilion');
    setSpaceTagline('');
    setSpaceDesc('');
    setSpaceSeated(120);
    setSpaceCocktail(180);
    setSpaceArea(400);
    setSpaceRate(12000);
    setSpaceImage(VILLA_PARADISE_IMAGE_GALLERY[0].url);
    setSpaceAmenities('Travertine Colonnade, Private Kitchen, Integrated Sound');
    setSpacePublished(true);
    setSpaceFormError(null);
    setSpaceEditorOpen(true);
  };

  const openEditSpaceEditor = (space: VillaParadiseSpace) => {
    setEditingSpaceId(space.id);
    setSpaceName(space.name);
    setSpaceSlug(space.slug);
    setSpaceCategory(space.category);
    setSpaceTagline(space.tagline);
    setSpaceDesc(space.description);
    setSpaceSeated(space.capacitySeated);
    setSpaceCocktail(space.capacityCocktail);
    setSpaceArea(space.areaSqm);
    setSpaceRate(space.baseRateUsd);
    setSpaceImage(space.imageUrl);
    setSpaceAmenities(space.amenities.join(', '));
    setSpacePublished(space.published);
    setSpaceFormError(null);
    setSpaceEditorOpen(true);
  };

  const handleSaveSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    setSpaceFormError(null);

    const normalizedSlug = spaceSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-');
    if (!normalizedSlug.startsWith('villa-paradise-') || normalizedSlug.length < 16) {
      setSpaceFormError('Slug/ID must start with "villa-paradise-" followed by a space identifier.');
      return;
    }

    const amenitiesList = spaceAmenities
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (amenitiesList.length === 0) {
      setSpaceFormError('Include at least 1 amenity.');
      return;
    }
    if (spaceName.trim().length < 3 || spaceTagline.trim().length < 5 || spaceDesc.trim().length < 10) {
      setSpaceFormError('Please complete name, tagline, and description.');
      return;
    }

    const docId = editingSpaceId || normalizedSlug;
    const path = `${VILLA_PARADISE_COLLECTIONS.spaces}/${docId}`;
    setSavingSpace(true);

    try {
      if (editingSpaceId) {
        await updateDoc(doc(db, VILLA_PARADISE_COLLECTIONS.spaces, docId), {
          slug: normalizedSlug.slice(0, 100),
          name: spaceName.trim().slice(0, 80),
          category: spaceCategory,
          tagline: spaceTagline.trim().slice(0, 140),
          description: spaceDesc.trim().slice(0, 1200),
          capacitySeated: Math.max(1, Math.round(spaceSeated)),
          capacityCocktail: Math.max(1, Math.round(spaceCocktail)),
          areaSqm: Math.max(10, Math.round(spaceArea)),
          baseRateUsd: Math.max(0, Number(spaceRate)),
          imageUrl: spaceImage.slice(0, 240),
          amenities: amenitiesList,
          published: spacePublished,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, VILLA_PARADISE_COLLECTIONS.spaces, docId), {
          venueId: VILLA_PARADISE_ID,
          slug: normalizedSlug.slice(0, 100),
          name: spaceName.trim().slice(0, 80),
          category: spaceCategory,
          tagline: spaceTagline.trim().slice(0, 140),
          description: spaceDesc.trim().slice(0, 1200),
          capacitySeated: Math.max(1, Math.round(spaceSeated)),
          capacityCocktail: Math.max(1, Math.round(spaceCocktail)),
          areaSqm: Math.max(10, Math.round(spaceArea)),
          baseRateUsd: Math.max(0, Number(spaceRate)),
          imageUrl: spaceImage.slice(0, 240),
          amenities: amenitiesList,
          published: spacePublished,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSpaceEditorOpen(false);
      await loadAllAdminData();
      await onSpacesMutated();
    } catch (err) {
      handleFirestoreError(err, editingSpaceId ? OperationType.UPDATE : OperationType.CREATE, path);
    } finally {
      setSavingSpace(false);
    }
  };

  const handleDeleteSpace = async (spaceId: string) => {
    const path = `${VILLA_PARADISE_COLLECTIONS.spaces}/${spaceId}`;
    try {
      await deleteDoc(doc(db, VILLA_PARADISE_COLLECTIONS.spaces, spaceId));
      await loadAllAdminData();
      await onSpacesMutated();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const updateInquiryStatus = async (inquiryId: string, status: InquiryStatus) => {
    const path = `${VILLA_PARADISE_COLLECTIONS.inquiries}/${inquiryId}`;
    try {
      await updateDoc(doc(db, VILLA_PARADISE_COLLECTIONS.inquiries, inquiryId), {
        status,
        updatedAt: serverTimestamp(),
      });
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantError(null);
    const uid = grantUid.trim();
    const email = grantEmail.trim();
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
      setGrantError('Enter a valid Firebase User UID.');
      return;
    }
    if (!email.includes('@')) {
      setGrantError('Enter a valid email address.');
      return;
    }

    const path = `${VILLA_PARADISE_COLLECTIONS.admins}/${uid}`;
    try {
      await setDoc(doc(db, VILLA_PARADISE_COLLECTIONS.admins, uid), {
        venueId: VILLA_PARADISE_ID,
        uid,
        email,
        grantedBy: user.uid,
        createdAt: serverTimestamp(),
      });
      setGrantUid('');
      setGrantEmail('');
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    const path = `${VILLA_PARADISE_COLLECTIONS.admins}/${uid}`;
    try {
      await deleteDoc(doc(db, VILLA_PARADISE_COLLECTIONS.admins, uid));
      await loadAllAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return (
    <section id="villa-paradise-admin" className="min-h-[calc(100vh-4rem)] bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0 space-y-6">
          <div className="bg-white border border-[#E4E1D8] rounded-xl p-5 space-y-4">
            <div className="space-y-1 pb-4 border-b border-[#E4E1D8]">
              <p className="text-xs font-medium text-[#1B4D3E]">Estate Console</p>
              <p className="font-display text-xl font-semibold text-[#141817]">Villa Paradise</p>
              <p className="text-xs font-mono text-[#4A524F] truncate">{user.email}</p>
            </div>

            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className={`w-full px-3 py-2 text-left text-sm font-medium rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'bookings'
                    ? 'bg-[#1B4D3E] text-white'
                    : 'text-[#4A524F] hover:bg-[#F3F1EC] hover:text-[#141817]'
                }`}
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Reservations</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('spaces')}
                className={`w-full px-3 py-2 text-left text-sm font-medium rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'spaces'
                    ? 'bg-[#1B4D3E] text-white'
                    : 'text-[#4A524F] hover:bg-[#F3F1EC] hover:text-[#141817]'
                }`}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Venue Spaces</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('inquiries')}
                className={`w-full px-3 py-2 text-left text-sm font-medium rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'inquiries'
                    ? 'bg-[#1B4D3E] text-white'
                    : 'text-[#4A524F] hover:bg-[#F3F1EC] hover:text-[#141817]'
                }`}
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Tour Inquiries</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('access')}
                className={`w-full px-3 py-2 text-left text-sm font-medium rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === 'access'
                    ? 'bg-[#1B4D3E] text-white'
                    : 'text-[#4A524F] hover:bg-[#F3F1EC] hover:text-[#141817]'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Access &amp; IDs</span>
              </button>
            </nav>

            <div className="pt-4 border-t border-[#E4E1D8]">
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full px-3 py-2 text-left text-xs font-medium text-[#4A524F] hover:text-[#141817] hover:bg-[#F3F1EC] rounded-lg flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Admin Workspace */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Breadcrumb & Primary Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#4A524F] font-mono">
                villa-paradise / admin / {activeTab}
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#141817] mt-0.5">
                {activeTab === 'bookings' && 'Reservations & Event Pipeline'}
                {activeTab === 'spaces' && 'Architectural Spaces Catalog'}
                {activeTab === 'inquiries' && 'Concierge & Private Tours'}
                {activeTab === 'access' && 'Access Control & Database Registry'}
              </h1>
            </div>
            {activeTab === 'spaces' && (
              <button
                type="button"
                onClick={openNewSpaceEditor}
                className="px-4 py-2 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-xs font-medium rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Space</span>
              </button>
            )}
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E4E1D8] rounded-xl p-4">
              <p className="text-xs text-[#4A524F]">Total Bookings</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#141817] mt-1">
                {kpis.totalBookings}
              </p>
            </div>
            <div className="bg-white border border-[#E4E1D8] rounded-xl p-4">
              <p className="text-xs text-[#4A524F]">Pending Review</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#92400E] mt-1">
                {kpis.pendingCount}
              </p>
            </div>
            <div className="bg-white border border-[#E4E1D8] rounded-xl p-4">
              <p className="text-xs text-[#4A524F]">Confirmed Value</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#166534] mt-1">
                ${kpis.confirmedRevenue.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#E4E1D8] rounded-xl p-4">
              <p className="text-xs text-[#4A524F]">Published Spaces</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#141817] mt-1">
                {kpis.publishedSpaces}
              </p>
            </div>
          </div>

          {/* TAB 1: BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="bg-white border border-[#E4E1D8] rounded-xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#E4E1D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#6B726E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search guest, email, space, or ID..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg focus:outline-none focus:border-[#1B4D3E]"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg overflow-x-auto">
                  {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setBookingStatusFilter(status)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize whitespace-nowrap cursor-pointer ${
                          bookingStatusFilter === status
                            ? 'bg-white text-[#141817] shadow-xs'
                            : 'text-[#4A524F] hover:text-[#141817]'
                        }`}
                      >
                        {status}
                      </button>
                    ),
                  )}
                </div>
              </div>

              {loading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-11 bg-[#F3F1EC] rounded-md animate-pulse" />
                  ))}
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#4A524F]">
                  No reservation requests match your current filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E4E1D8] bg-[#FAF9F6] text-xs font-medium text-[#4A524F]">
                        <th className="py-3 px-4">Guest &amp; ID</th>
                        <th className="py-3 px-4">Space &amp; Package</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4 text-right">Guests</th>
                        <th className="py-3 px-4 text-right">Total</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Manage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E1D8] text-sm">
                      {filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-[#FAF9F6] align-top">
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-[#141817]">{b.guestName}</div>
                            <div className="text-xs text-[#4A524F]">{b.guestEmail}</div>
                            <div className="text-[11px] font-mono text-[#6B726E] mt-0.5">
                              {b.id}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-xs font-medium text-[#141817]">{b.spaceName}</div>
                            <div className="text-xs text-[#4A524F]">
                              {b.packageTier} · {b.eventType}
                            </div>
                            {b.notes && (
                              <p className="text-xs text-[#4A524F] mt-1 max-w-xs">{b.notes}</p>
                            )}
                            {editingNotesId === b.id ? (
                              <div className="mt-2 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={notesDraft}
                                  onChange={(e) => setNotesDraft(e.target.value)}
                                  placeholder="Internal/concierge note..."
                                  className="px-2.5 py-1 text-xs bg-white border border-[#D4CFC3] rounded-md w-48"
                                />
                                <button
                                  type="button"
                                  onClick={() => void saveAdminNotes(b.id)}
                                  className="px-2.5 py-1 bg-[#1B4D3E] text-white text-xs rounded-md cursor-pointer"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingNotesId(null)}
                                  className="text-xs text-[#4A524F] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNotesId(b.id);
                                  setNotesDraft(b.adminNotes || '');
                                }}
                                className="mt-1 text-xs text-[#1B4D3E] hover:underline cursor-pointer"
                              >
                                {b.adminNotes ? `Note: ${b.adminNotes}` : '+ Add concierge note'}
                              </button>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-[#141817]">
                            {b.eventDate}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#141817]">
                            {b.guestCount}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium text-[#141817]">
                            ${b.estimatedTotalUsd.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium capitalize ${BOOKING_STATUS_TONES[b.status]}`}
                            >
                              {b.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <select
                                aria-label={`Update status for ${b.id}`}
                                value={b.status}
                                onChange={(e) =>
                                  void updateBookingStatus(b.id, e.target.value as BookingStatus)
                                }
                                className="px-2 py-1 text-xs bg-[#FAF9F6] border border-[#D4CFC3] rounded-md"
                              >
                                <option value="pending">Pending</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                              <button
                                type="button"
                                aria-label={`Delete booking ${b.id}`}
                                onClick={() => void removeBooking(b.id)}
                                className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VENUE SPACES */}
          {activeTab === 'spaces' && (
            <div className="space-y-4">
              {spaces.length === 0 && (
                <div className="bg-white border border-[#E4E1D8] rounded-xl p-8 text-center space-y-4">
                  <h2 className="font-display text-2xl font-semibold text-[#141817]">
                    No spaces published yet in villa-paradise
                  </h2>
                  <p className="text-sm text-[#4A524F] max-w-md mx-auto">
                    Initialize the 4 flagship Villa Paradise event spaces in Firestore or create a
                    custom space.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await onSeedDefaultSpaces();
                        await loadAllAdminData();
                      }}
                      className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg hover:bg-[#133A2E] cursor-pointer"
                    >
                      Initialize 4 Default Spaces
                    </button>
                    <button
                      type="button"
                      onClick={openNewSpaceEditor}
                      className="px-4 py-2 border border-[#D4CFC3] bg-white text-xs font-medium rounded-lg hover:bg-[#F3F1EC] cursor-pointer"
                    >
                      Create Custom Space
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {spaces.map((space) => (
                  <div
                    key={space.id}
                    className="bg-white border border-[#E4E1D8] rounded-xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-4/3 bg-[#F3F1EC] overflow-hidden">
                      <SpaceImage
                        src={space.imageUrl}
                        alt={space.name}
                        title={space.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#4A524F]">
                          <span>
                            {space.category} · {space.areaSqm} m²
                          </span>
                          <span
                            className={`font-medium ${
                              space.published ? 'text-[#166534]' : 'text-[#92400E]'
                            }`}
                          >
                            {space.published ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        <h3 className="font-display text-2xl font-semibold text-[#141817]">
                          {space.name}
                        </h3>
                        <p className="text-xs font-mono text-[#6B726E]">{space.id}</p>
                        <p className="text-sm text-[#4A524F]">{space.tagline}</p>
                      </div>

                      <div className="pt-3 border-t border-[#E4E1D8] flex items-center justify-between gap-3">
                        <span className="text-sm font-mono tabular-nums font-medium text-[#141817]">
                          ${space.baseRateUsd.toLocaleString()} / day
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditSpaceEditor(space)}
                            className="px-3 py-1.5 border border-[#D4CFC3] text-xs font-medium rounded-md hover:bg-[#F3F1EC] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSpace(space.id)}
                            className="p-1.5 text-[#991B1B] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                            aria-label={`Delete ${space.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {spaceEditorOpen && (
                <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
                  <form
                    onSubmit={(e) => void handleSaveSpace(e)}
                    className="bg-white border border-[#E4E1D8] rounded-xl w-full max-w-2xl p-6 sm:p-8 space-y-4 my-8"
                  >
                    <h2 className="font-display text-2xl font-semibold text-[#141817]">
                      {editingSpaceId ? 'Edit Villa Paradise Space' : 'Add Villa Paradise Space'}
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Space Name
                        </label>
                        <input
                          type="text"
                          required
                          value={spaceName}
                          onChange={(e) => {
                            setSpaceName(e.target.value);
                            if (!editingSpaceId) {
                              const suffix = e.target.value
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, '-')
                                .replace(/^-|-$/g, '');
                              setSpaceSlug(`villa-paradise-${suffix}`);
                            }
                          }}
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Canonical ID / Slug
                        </label>
                        <input
                          type="text"
                          required
                          disabled={Boolean(editingSpaceId)}
                          value={spaceSlug}
                          onChange={(e) => setSpaceSlug(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Category
                        </label>
                        <select
                          value={spaceCategory}
                          onChange={(e) => setSpaceCategory(e.target.value as SpaceCategory)}
                          className="w-full px-2.5 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                        >
                          <option value="Pavilion">Pavilion</option>
                          <option value="Garden">Garden</option>
                          <option value="Conservatory">Conservatory</option>
                          <option value="Terrace">Terrace</option>
                          <option value="Estate">Estate</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Seated Cap
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={spaceSeated}
                          onChange={(e) => setSpaceSeated(Number(e.target.value))}
                          className="w-full px-2.5 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Cocktail Cap
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={spaceCocktail}
                          onChange={(e) => setSpaceCocktail(Number(e.target.value))}
                          className="w-full px-2.5 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Area (m²)
                        </label>
                        <input
                          type="number"
                          required
                          min={10}
                          value={spaceArea}
                          onChange={(e) => setSpaceArea(Number(e.target.value))}
                          className="w-full px-2.5 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Base Day Rate (USD)
                        </label>
                        <input
                          type="number"
                          required
                          min={0}
                          value={spaceRate}
                          onChange={(e) => setSpaceRate(Number(e.target.value))}
                          className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#4A524F] mb-1">
                          Architectural Photo
                        </label>
                        <select
                          value={spaceImage}
                          onChange={(e) => setSpaceImage(e.target.value)}
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                        >
                          {VILLA_PARADISE_IMAGE_GALLERY.map((img) => (
                            <option key={img.url} value={img.url}>
                              {img.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#4A524F] mb-1">
                        Tagline
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={140}
                        value={spaceTagline}
                        onChange={(e) => setSpaceTagline(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#4A524F] mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        required
                        maxLength={1200}
                        value={spaceDesc}
                        onChange={(e) => setSpaceDesc(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#4A524F] mb-1">
                        Amenities (comma-separated, up to 10)
                      </label>
                      <input
                        type="text"
                        required
                        value={spaceAmenities}
                        onChange={(e) => setSpaceAmenities(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm text-[#141817] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={spacePublished}
                        onChange={(e) => setSpacePublished(e.target.checked)}
                        className="rounded border-[#D4CFC3]"
                      />
                      <span>Published on Villa Paradise public showcase</span>
                    </label>

                    {spaceFormError && (
                      <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/70 px-3 py-2 rounded-lg">
                        {spaceFormError}
                      </p>
                    )}

                    <div className="pt-2 flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setSpaceEditorOpen(false)}
                        className="px-4 py-2 border border-[#D4CFC3] text-xs font-medium rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingSpace}
                        className="px-5 py-2 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg hover:bg-[#133A2E] cursor-pointer disabled:opacity-60"
                      >
                        {savingSpace ? 'Saving...' : 'Save Space'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: INQUIRIES */}
          {activeTab === 'inquiries' && (
            <div className="bg-white border border-[#E4E1D8] rounded-xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#E4E1D8] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#4A524F]">
                  {filteredInquiries.length} inquiries
                </span>
                <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg">
                  {(['all', 'new', 'reviewed', 'scheduled', 'archived'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setInquiryFilter(status)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                        inquiryFilter === status
                          ? 'bg-white text-[#141817] shadow-xs'
                          : 'text-[#4A524F] hover:text-[#141817]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {filteredInquiries.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#4A524F]">
                  No tour inquiries in this status.
                </p>
              ) : (
                <div className="divide-y divide-[#E4E1D8]">
                  {filteredInquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A524F]">
                          <span className="font-semibold text-[#141817]">{inq.name}</span>
                          <span aria-hidden="true">·</span>
                          <span>{inq.email}</span>
                          {inq.phone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{inq.phone}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">Preferred: {inq.preferredDate}</span>
                        </div>
                        <p className="text-sm text-[#141817]">{inq.message}</p>
                        <p className="text-[11px] font-mono text-[#6B726E]">{inq.id}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-medium capitalize ${INQUIRY_STATUS_TONES[inq.status]}`}
                        >
                          {inq.status}
                        </span>
                        <select
                          aria-label={`Update inquiry status for ${inq.id}`}
                          value={inq.status}
                          onChange={(e) =>
                            void updateInquiryStatus(inq.id, e.target.value as InquiryStatus)
                          }
                          className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#D4CFC3] rounded-md"
                        >
                          <option value="new">New</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ACCESS & CANONICAL IDS */}
          {activeTab === 'access' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E4E1D8] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#141817]">
                  Canonical Villa Paradise Identifiers
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3 bg-[#FAF9F6] border border-[#E4E1D8] rounded-lg">
                    <div className="text-[#4A524F]">Firestore Database ID</div>
                    <div className="text-[#141817] font-semibold mt-1">{FIREBASE_DB_ID}</div>
                  </div>
                  <div className="p-3 bg-[#FAF9F6] border border-[#E4E1D8] rounded-lg">
                    <div className="text-[#4A524F]">Canonical Venue ID</div>
                    <div className="text-[#141817] font-semibold mt-1">{VILLA_PARADISE_ID}</div>
                  </div>
                  <div className="p-3 bg-[#FAF9F6] border border-[#E4E1D8] rounded-lg">
                    <div className="text-[#4A524F]">Collections</div>
                    <div className="text-[#141817] mt-1">
                      {Object.values(VILLA_PARADISE_COLLECTIONS).join(', ')}
                    </div>
                  </div>
                  <div className="p-3 bg-[#FAF9F6] border border-[#E4E1D8] rounded-lg">
                    <div className="text-[#4A524F]">Firebase Project ID</div>
                    <div className="text-[#141817] mt-1">{FIREBASE_PROJECT_ID}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E4E1D8] rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#141817]">
                    Grant Admin Access
                  </h2>
                  <p className="text-xs text-[#4A524F] mt-1">
                    Register additional staff accounts in{' '}
                    <span className="font-mono">villa-paradise-admins</span>.
                  </p>
                </div>

                <form
                  onSubmit={(e) => void handleGrantAdmin(e)}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                >
                  <div>
                    <label className="block text-xs font-medium text-[#4A524F] mb-1">
                      Firebase User UID
                    </label>
                    <input
                      type="text"
                      required
                      value={grantUid}
                      onChange={(e) => setGrantUid(e.target.value)}
                      placeholder="Select from registered users below"
                      className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4A524F] mb-1">
                      Verified Email
                    </label>
                    <input
                      type="email"
                      required
                      value={grantEmail}
                      onChange={(e) => setGrantEmail(e.target.value)}
                      placeholder="staff@villaparadise.estate"
                      className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D4CFC3] rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-xs font-medium rounded-lg cursor-pointer"
                  >
                    Grant Admin Role
                  </button>
                </form>

                {grantError && <p className="text-xs text-[#991B1B]">{grantError}</p>}

                <div className="border-t border-[#E4E1D8] pt-4 space-y-2">
                  <h3 className="text-xs font-medium text-[#4A524F]">
                    Active Delegated Admins ({admins.length})
                  </h3>
                  {admins.length === 0 ? (
                    <p className="text-xs text-[#6B726E]">
                      Only the primary owner email is currently active.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E4E1D8]">
                      {admins.map((a) => (
                        <div
                          key={a.id}
                          className="py-2.5 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <span className="font-medium text-[#141817]">{a.email}</span>
                            <span className="font-mono text-[#6B726E] ml-2">{a.uid}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleRevokeAdmin(a.id)}
                            className="text-[#991B1B] hover:underline cursor-pointer"
                          >
                            Revoke
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#E4E1D8] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E4E1D8] flex items-center justify-between">
                  <h2 className="font-display text-xl font-semibold text-[#141817]">
                    Registered Guest Accounts
                  </h2>
                  <span className="text-xs font-mono text-[#4A524F]">{users.length} users</span>
                </div>
                {users.length === 0 ? (
                  <p className="p-6 text-xs text-[#4A524F]">No registered user profiles yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E4E1D8] bg-[#FAF9F6] text-[#4A524F]">
                          <th className="py-2.5 px-6">Name</th>
                          <th className="py-2.5 px-4">Email</th>
                          <th className="py-2.5 px-4">UID</th>
                          <th className="py-2.5 px-6 text-right">Quick Fill</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E4E1D8]">
                        {users.map((u) => (
                          <tr key={u.id}>
                            <td className="py-2.5 px-6 font-medium text-[#141817]">
                              {u.displayName}
                            </td>
                            <td className="py-2.5 px-4 text-[#4A524F]">{u.email}</td>
                            <td className="py-2.5 px-4 font-mono text-[#6B726E]">{u.userId}</td>
                            <td className="py-2.5 px-6 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setGrantUid(u.userId);
                                  setGrantEmail(u.email);
                                }}
                                className="text-[#1B4D3E] hover:underline cursor-pointer"
                              >
                                Select for Admin
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
