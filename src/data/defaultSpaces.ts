import { PackageTier, VillaParadiseSpace } from '../types/villaParadise';

export const VILLA_PARADISE_HERO_IMAGE =
  '/src/assets/images/villa_paradise_hero_1796646038784.jpg';

export const VILLA_PARADISE_IMAGE_GALLERY = [
  {
    label: 'The Grand Ocean Pavilion',
    url: '/src/assets/images/villa_paradise_pavilion_1796646039780.jpg',
  },
  {
    label: 'Botanical Olive Courtyard',
    url: '/src/assets/images/villa_paradise_courtyard_1796646040178.jpg',
  },
  {
    label: 'The Glass Conservatory',
    url: '/src/assets/images/villa_paradise_conservatory_1796646040845.jpg',
  },
  {
    label: 'Cliffside Sunset Terrace',
    url: '/src/assets/images/villa_paradise_terrace_1796646040768.jpg',
  },
  {
    label: 'Villa Paradise Estate Grounds',
    url: VILLA_PARADISE_HERO_IMAGE,
  },
] as const;

export const DEFAULT_VILLA_PARADISE_SPACES: Omit<VillaParadiseSpace, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'villa-paradise-grand-pavilion',
    venueId: 'villa-paradise',
    slug: 'villa-paradise-grand-pavilion',
    name: 'The Grand Ocean Pavilion',
    category: 'Pavilion',
    tagline: 'Open-air travertine arches framing uninterrupted Mediterranean horizon views.',
    description:
      'Anchored by hand-carved limestone colonnades and timber coffered ceilings, The Grand Ocean Pavilion hosts formal gala dinners, wedding receptions, and executive summits with direct access to the infinity reflection terrace.',
    capacitySeated: 240,
    capacityCocktail: 360,
    areaSqm: 680,
    baseRateUsd: 16500,
    imageUrl: '/src/assets/images/villa_paradise_pavilion_1796646039780.jpg',
    amenities: [
      'Travertine Colonnade',
      'Private Catering Prep Kitchen',
      'Integrated Acoustic Array',
      'Bridal & VIP Suite Access',
      'Retractable Weather Screens',
    ],
    published: true,
  },
  {
    id: 'villa-paradise-botanical-courtyard',
    venueId: 'villa-paradise',
    slug: 'villa-paradise-botanical-courtyard',
    name: 'Botanical Olive Courtyard',
    category: 'Garden',
    tagline: 'Whitewashed stone sanctuary shaded by century-old olive trees and bougainvillea.',
    description:
      'Enclosed by sunlit limestone walls and anchored by a carved travertine fountain, the courtyard offers calm natural acoustics and timeless architectural framing for daytime ceremonies and intimate chamber concerts.',
    capacitySeated: 140,
    capacityCocktail: 210,
    areaSqm: 440,
    baseRateUsd: 11200,
    imageUrl: '/src/assets/images/villa_paradise_courtyard_1796646040178.jpg',
    amenities: [
      'Carved Limestone Fountain',
      'Mature Olive Canopy',
      'Ceremony Seating Included',
      'Concealed Power Distribution',
      'Private Rear Processional Gate',
    ],
    published: true,
  },
  {
    id: 'villa-paradise-glass-conservatory',
    venueId: 'villa-paradise',
    slug: 'villa-paradise-glass-conservatory',
    name: 'The Glass Conservatory',
    category: 'Conservatory',
    tagline: 'Steel-and-glass orangery glowing with brass lanterns and fruiting citrus groves.',
    description:
      'Designed for twilight cocktail hours, winter receptions, and refined late-evening lounges, The Glass Conservatory pairs custom travertine marble bars with climate-controlled botanical splendor under an arched glass vault.',
    capacitySeated: 110,
    capacityCocktail: 180,
    areaSqm: 390,
    baseRateUsd: 12800,
    imageUrl: '/src/assets/images/villa_paradise_conservatory_1796646040845.jpg',
    amenities: [
      'Full Climate Control',
      'Travertine Marble Bar',
      'Dimmable Brass Lanterns',
      'Lounge Furniture Collection',
      'All-Weather Reception Backup',
    ],
    published: true,
  },
  {
    id: 'villa-paradise-cliffside-terrace',
    venueId: 'villa-paradise',
    slug: 'villa-paradise-cliffside-terrace',
    name: 'Cliffside Sunset Terrace',
    category: 'Terrace',
    tagline: 'Elevated coastal stone deck beneath a minimalist cedar pergola at golden hour.',
    description:
      'Suspended above turquoise coastal waters with glass balustrades and warm architectural floor lanterns, the Cliffside Sunset Terrace delivers an unmistakable vantage point for rehearsal dinners, brand launches, and sunset toasts.',
    capacitySeated: 90,
    capacityCocktail: 150,
    areaSqm: 320,
    baseRateUsd: 9800,
    imageUrl: '/src/assets/images/villa_paradise_terrace_1796646040768.jpg',
    amenities: [
      'Unobstructed West Sunset View',
      'Custom Cedar Pergola',
      'Architectural Floor Lanterns',
      'Dedicated Sommelier Pantry',
      'Valet Terrace Elevator',
    ],
    published: true,
  },
];

export interface PackageSpec {
  tier: PackageTier;
  audience: string;
  multiplier: number;
  hoursIncluded: string;
  staffing: string;
  culinaryAndBar: string;
  production: string;
  summary: string;
}

export const VILLA_PARADISE_PACKAGES: PackageSpec[] = [
  {
    tier: 'Essential',
    audience: 'For intimate ceremonies & editorial productions',
    multiplier: 1,
    hoursIncluded: '8-hour private access',
    staffing: 'Estate Manager & 2 Valet Attendants',
    culinaryAndBar: 'Preferred caterer kitchen & pantry access',
    production: 'Architectural uplighting & standard furniture',
    summary: 'Pure architectural access to your selected Villa Paradise space with core estate stewardship.',
  },
  {
    tier: 'Signature',
    audience: 'For full-day weddings & executive galas',
    multiplier: 1.35,
    hoursIncluded: '14-hour exclusive access',
    staffing: 'Dedicated Concierge, Security & 4 Valets',
    culinaryAndBar: 'Private bridal/VIP suites & bar glassware suite',
    production: 'Custom acoustic calibration & rehearsal window',
    summary: 'Comprehensive event infrastructure including pre-event rehearsal, VIP quarters, and concierge direction.',
  },
  {
    tier: 'Full Estate',
    audience: 'For multi-space buyouts & flagship summits',
    multiplier: 1.85,
    hoursIncluded: '24-hour full-estate buyout',
    staffing: 'Full hospitality crew, security & dock concierge',
    culinaryAndBar: 'All 4 spaces, infinity pool deck & cellar access',
    production: 'Full technical rigging clearance & sound curfew extension',
    summary: 'Complete privacy across all 14,200 m² of Villa Paradise grounds, pavilions, and coastal terraces.',
  },
];

export function calculateEstimatedTotal(baseRateUsd: number, packageTier: PackageTier): number {
  const pkg = VILLA_PARADISE_PACKAGES.find((p) => p.tier === packageTier);
  const multiplier = pkg ? pkg.multiplier : 1;
  return Math.round(baseRateUsd * multiplier);
}
