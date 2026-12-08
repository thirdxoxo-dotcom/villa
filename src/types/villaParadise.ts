import { Timestamp } from 'firebase/firestore';

export type SpaceCategory = 'Pavilion' | 'Garden' | 'Conservatory' | 'Terrace' | 'Estate';
export type EventType =
  | 'Wedding'
  | 'Gala Dinner'
  | 'Corporate Retreat'
  | 'Private Celebration'
  | 'Editorial Shoot';
export type PackageTier = 'Essential' | 'Signature' | 'Full Estate';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type InquiryStatus = 'new' | 'reviewed' | 'scheduled' | 'archived';
export type UserRole = 'guest' | 'admin';

export interface VillaParadiseSpace {
  id: string;
  venueId: 'villa-paradise';
  slug: string;
  name: string;
  category: SpaceCategory;
  tagline: string;
  description: string;
  capacitySeated: number;
  capacityCocktail: number;
  areaSqm: number;
  baseRateUsd: number;
  imageUrl: string;
  amenities: string[];
  published: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VillaParadiseBooking {
  id: string;
  venueId: 'villa-paradise';
  spaceId: string;
  spaceName: string;
  userId: string;
  guestName: string;
  guestEmail: string;
  eventType: EventType;
  eventDate: string;
  guestCount: number;
  packageTier: PackageTier;
  estimatedTotalUsd: number;
  notes: string;
  adminNotes: string;
  status: BookingStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VillaParadiseInquiry {
  id: string;
  venueId: 'villa-paradise';
  userId: string;
  name: string;
  email: string;
  phone: string;
  preferredDate: string;
  message: string;
  status: InquiryStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VillaParadiseUser {
  id: string;
  venueId: 'villa-paradise';
  userId: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VillaParadiseAdmin {
  id: string;
  venueId: 'villa-paradise';
  uid: string;
  email: string;
  grantedBy: string;
  createdAt?: Timestamp;
}
