import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  VILLA_PARADISE_HERO_IMAGE,
  VILLA_PARADISE_PACKAGES,
} from '../data/defaultSpaces';
import { PackageTier, SpaceCategory, VillaParadiseSpace } from '../types/villaParadise';
import { SpaceImage } from './SpaceImage';

interface ShowcaseSectionsProps {
  spaces: VillaParadiseSpace[];
  usingFallbackPreview: boolean;
  isAdmin: boolean;
  onSeedSpaces: () => Promise<void>;
  onSelectSpaceToBook: (spaceId: string) => void;
  onSelectTierToBook: (tier: PackageTier) => void;
  onScrollToSpaces: () => void;
}

const CATEGORIES: Array<'All' | SpaceCategory> = [
  'All',
  'Pavilion',
  'Garden',
  'Conservatory',
  'Terrace',
];

export function ShowcaseSections({
  spaces,
  usingFallbackPreview,
  isAdmin,
  onSeedSpaces,
  onSelectSpaceToBook,
  onSelectTierToBook,
  onScrollToSpaces,
}: ShowcaseSectionsProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | SpaceCategory>('All');
  const [seeding, setSeeding] = useState(false);

  const filteredSpaces = useMemo(() => {
    if (selectedCategory === 'All') return spaces;
    return spaces.filter((s) => s.category === selectedCategory);
  }, [spaces, selectedCategory]);

  return (
    <>
      {/* Hero Section */}
      <section id="villa-paradise-hero" className="relative bg-[#141817] text-white overflow-hidden">
        <div className="relative h-[540px] sm:h-[620px] lg:h-[680px]">
          <SpaceImage
            src={VILLA_PARADISE_HERO_IMAGE}
            alt="Villa Paradise Mediterranean coastal estate overlooking the sea at twilight"
            title="Villa Paradise"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/25" />

          <div className="absolute inset-0 flex items-end">
            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16">
              <div className="max-w-2xl space-y-5">
                <p className="text-xs font-medium tracking-wide text-white/80">
                  Private Coastal Estate &amp; Architectural Event Venue
                </p>
                <h1
                  className="font-display font-semibold text-white text-balance leading-[1.06]"
                  style={{ fontSize: 'clamp(2.4rem, 4.5vw, 4.1rem)' }}
                >
                  Limestone architecture framed by open horizon
                </h1>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                  Four interconnected coastal pavilions, olive courtyards, and cliffside terraces
                  crafted for weddings, executive summits, and evening galas of up to 450 guests.
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectSpaceToBook(spaces[0]?.id || 'villa-paradise-grand-pavilion')}
                    className="px-6 py-3 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>Reserve Your Date</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onScrollToSpaces}
                    className="px-4 py-3 text-sm font-medium text-white/90 hover:text-white underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    Explore Architectural Spaces
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Estate Strip */}
        <div className="bg-[#FAF9F6] text-[#141817] border-b border-[#E4E1D8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#141817]">4</p>
              <p className="text-xs text-[#4A524F]">Distinct Architectural Spaces</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#141817]">450</p>
              <p className="text-xs text-[#4A524F]">Maximum Full-Estate Guests</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#141817]">
                14,200 m²
              </p>
              <p className="text-xs text-[#4A524F]">Private Cliffside Grounds</p>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-semibold font-mono tabular-nums text-[#141817]">
                1 Event / Day
              </p>
              <p className="text-xs text-[#4A524F]">Guaranteed Estate Exclusivity</p>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Spaces Showcase */}
      <section id="villa-paradise-spaces" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#E4E1D8]">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-[#1B4D3E]">01. Architectural Spaces</p>
            <h2 className="font-display text-4xl font-semibold text-[#141817] text-balance">
              Settings tailored to every chapter of your gathering
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg self-start md:self-auto">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-white text-[#141817] shadow-xs'
                    : 'text-[#4A524F] hover:text-[#141817]'
                }`}
              >
                {category === 'All' ? 'All Spaces' : category}
              </button>
            ))}
          </div>
        </div>

        {usingFallbackPreview && isAdmin && (
          <div className="mt-6 p-4 bg-[#F3F1EC] border border-[#E4E1D8] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#4A524F]">
              Viewing built-in Villa Paradise preview catalog. Publish these 4 spaces to your{' '}
              <span className="font-mono text-[#141817]">villa-paradise</span> Firestore database so
              guests can submit live bookings.
            </p>
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedSpaces();
                } finally {
                  setSeeding(false);
                }
              }}
              className="px-4 py-2 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg hover:bg-[#133A2E] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {seeding ? 'Publishing...' : 'Publish Spaces to Database'}
            </button>
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredSpaces.map((space) => (
            <article
              key={space.id}
              id={space.id}
              className="bg-white border border-[#E4E1D8] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-4/3 bg-[#F3F1EC] overflow-hidden">
                <SpaceImage
                  src={space.imageUrl}
                  alt={`${space.name} at Villa Paradise`}
                  title={space.name}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                />
              </div>

              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  {/* Unboxed Typographic Metadata (Zero-Pill Rule) */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A524F]">
                    <span>{space.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{space.capacitySeated} seated</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{space.capacityCocktail} cocktail</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{space.areaSqm} m²</span>
                  </div>

                  <h3 className="font-display text-3xl font-semibold text-[#141817]">
                    {space.name}
                  </h3>
                  <p className="text-sm font-medium text-[#141817]">{space.tagline}</p>
                  <p className="text-sm text-[#4A524F] leading-relaxed">{space.description}</p>
                  <p className="text-xs text-[#6B726E] pt-1">
                    {space.amenities.slice(0, 4).join(' · ')}
                  </p>
                </div>

                <div className="pt-5 border-t border-[#E4E1D8] flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#4A524F]">Base Estate Rate</p>
                    <p className="text-lg font-semibold font-mono tabular-nums text-[#141817]">
                      ${space.baseRateUsd.toLocaleString()}
                      <span className="text-xs font-sans font-normal text-[#4A524F]"> / day</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSpaceToBook(space.id)}
                    className="px-4 py-2.5 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Request Date
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Event Packages & Comparison Matrix */}
      <section
        id="villa-paradise-packages"
        className="py-20 border-t border-[#E4E1D8] bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-[#1B4D3E]">02. Event Packages</p>
            <h2 className="font-display text-4xl font-semibold text-[#141817] text-balance">
              Transparent estate stewardship tiers
            </h2>
            <p className="text-sm text-[#4A524F] leading-relaxed">
              Every tier scales cleanly from your selected space’s base rate with explicit staffing,
              access hours, and production inclusions.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {VILLA_PARADISE_PACKAGES.map((pkg) => (
              <div
                key={pkg.tier}
                className={`border rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6 ${
                  pkg.tier === 'Signature'
                    ? 'border-[#1B4D3E] bg-[#FAF9F6]'
                    : 'border-[#E4E1D8] bg-white'
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[#1B4D3E]">{pkg.audience}</p>
                    <h3 className="font-display text-3xl font-semibold text-[#141817]">
                      {pkg.tier}
                    </h3>
                    <p className="text-sm text-[#4A524F]">{pkg.summary}</p>
                  </div>

                  <div className="pt-4 border-t border-[#E4E1D8] space-y-3 text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#4A524F]">Rate Multiplier</span>
                      <span className="font-mono font-medium text-[#141817]">
                        {pkg.multiplier.toFixed(2)}x space base
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#4A524F]">Access Window</span>
                      <span className="font-medium text-[#141817] text-right">
                        {pkg.hoursIncluded}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#4A524F]">Staffing</span>
                      <span className="font-medium text-[#141817] text-right">{pkg.staffing}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#4A524F]">Culinary &amp; Suites</span>
                      <span className="font-medium text-[#141817] text-right">
                        {pkg.culinaryAndBar}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#4A524F]">Production</span>
                      <span className="font-medium text-[#141817] text-right">
                        {pkg.production}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTierToBook(pkg.tier)}
                  className={`w-full py-2.5 px-4 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    pkg.tier === 'Signature'
                      ? 'bg-[#1B4D3E] hover:bg-[#133A2E] text-white'
                      : 'border border-[#D4CFC3] bg-white hover:bg-[#F3F1EC] text-[#141817]'
                  }`}
                >
                  Select {pkg.tier} &amp; Request Date
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
