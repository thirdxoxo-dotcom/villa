/**
 * Villa Paradise Firestore Security Rules Test Suite (Dirty Dozen Specification)
 * Database ID: villa-paradise
 *
 * Run against Firebase Emulator Suite when @firebase/rules-unit-testing is available:
 * npx vitest run firestore.rules.test.ts
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    id: '01-shadow-field-booking',
    collection: 'villa-paradise-bookings',
    operation: 'create',
    payload: {
      venueId: 'villa-paradise',
      spaceId: 'villa-paradise-grand-pavilion',
      spaceName: 'The Grand Ocean Pavilion',
      userId: 'user-123',
      guestName: 'Test Guest',
      guestEmail: 'guest@example.com',
      eventType: 'Wedding',
      eventDate: '2027-06-15',
      guestCount: 120,
      packageTier: 'Signature',
      estimatedTotalUsd: 18500,
      notes: '',
      adminNotes: '',
      status: 'pending',
      isVipOverride: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '02-self-assigned-admin',
    collection: 'villa-paradise-users',
    operation: 'create',
    payload: {
      venueId: 'villa-paradise',
      userId: 'attacker-uid',
      displayName: 'Attacker',
      email: 'attacker@example.com',
      phone: '',
      role: 'admin',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '03-unverified-admin-email-spoof',
    collection: 'villa-paradise-spaces',
    operation: 'create',
    auth: { uid: 'spoof-uid', email: 'thirdxoxo@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '04-spoofed-booking-owner',
    collection: 'villa-paradise-bookings',
    operation: 'create',
    auth: { uid: 'attacker-uid', email_verified: true },
    payload: { userId: 'victim-uid', venueId: 'villa-paradise', status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '05-orphaned-space-reference',
    collection: 'villa-paradise-bookings',
    operation: 'create',
    payload: { spaceId: 'nonexistent-space-999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '06-forged-timestamp',
    collection: 'villa-paradise-bookings',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '07-status-shortcut-on-create',
    collection: 'villa-paradise-bookings',
    operation: 'create',
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '08-price-tampering-on-update',
    collection: 'villa-paradise-bookings',
    operation: 'update',
    payload: { status: 'cancelled', estimatedTotalUsd: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '09-terminal-state-reopen',
    collection: 'villa-paradise-bookings',
    operation: 'update',
    existingStatus: 'cancelled',
    payload: { status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '10-path-id-poisoning',
    collection: 'villa-paradise-bookings',
    docId: '../admin-override',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '11-pii-blanket-read',
    collection: 'villa-paradise-users',
    operation: 'list',
    auth: { uid: 'regular-user', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: '12-array-exhaustion',
    collection: 'villa-paradise-spaces',
    operation: 'create',
    payload: { amenities: Array.from({ length: 50 }, (_, i) => `Amenity ${i}`) },
    expected: 'PERMISSION_DENIED',
  },
] as const;
