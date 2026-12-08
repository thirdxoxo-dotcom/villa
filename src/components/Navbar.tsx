import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export type ActiveView = 'showcase' | 'portal' | 'admin';

interface NavbarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView, anchorId?: string) => void;
  onOpenAuth: (mode?: 'login' | 'signup') => void;
  onOpenBooking: () => void;
}

export function Navbar({ activeView, onNavigate, onOpenAuth, onOpenBooking }: NavbarProps) {
  const { user, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (view: ActiveView, anchor?: string) => {
    setMobileOpen(false);
    onNavigate(view, anchor);
  };

  return (
    <header
      id="villa-paradise-header"
      className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E4E1D8]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('showcase')}
          className="font-display text-2xl font-semibold tracking-tight text-[#141817] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Villa Paradise
        </button>

        {/* Zone 2: 4–5 single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A524F]">
          <button
            type="button"
            onClick={() => handleLink('showcase', 'villa-paradise-spaces')}
            className={`hover:text-[#141817] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'showcase' ? 'text-[#141817]' : ''
            }`}
          >
            Spaces
          </button>
          <button
            type="button"
            onClick={() => handleLink('showcase', 'villa-paradise-packages')}
            className="hover:text-[#141817] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Packages
          </button>
          <button
            type="button"
            onClick={() => handleLink('showcase', 'villa-paradise-inquiry')}
            className="hover:text-[#141817] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Private Tours
          </button>
          <button
            type="button"
            onClick={() => handleLink('portal')}
            className={`hover:text-[#141817] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'portal' ? 'text-[#1B4D3E] underline underline-offset-4' : ''
            }`}
          >
            My Bookings
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLink('admin')}
              className={`hover:text-[#141817] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'admin' ? 'text-[#1B4D3E] underline underline-offset-4' : ''
              }`}
            >
              Admin Panel
            </button>
          )}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onOpenBooking}
              className="hidden sm:inline-flex px-4 py-2 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reserve Date
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex px-4 py-2 bg-[#1B4D3E] hover:bg-[#133A2E] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 text-[#141817] rounded-lg hover:bg-[#F3F1EC] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4E1D8] bg-[#FAF9F6] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleLink('showcase', 'villa-paradise-spaces')}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#141817] rounded-lg hover:bg-[#F3F1EC]"
          >
            Spaces
          </button>
          <button
            type="button"
            onClick={() => handleLink('showcase', 'villa-paradise-packages')}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#141817] rounded-lg hover:bg-[#F3F1EC]"
          >
            Packages
          </button>
          <button
            type="button"
            onClick={() => handleLink('showcase', 'villa-paradise-inquiry')}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#141817] rounded-lg hover:bg-[#F3F1EC]"
          >
            Private Tours
          </button>
          <button
            type="button"
            onClick={() => handleLink('portal')}
            className="block w-full text-left px-3 py-2 text-sm font-medium text-[#141817] rounded-lg hover:bg-[#F3F1EC]"
          >
            My Bookings
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLink('admin')}
              className="block w-full text-left px-3 py-2 text-sm font-medium text-[#1B4D3E] rounded-lg hover:bg-[#F3F1EC]"
            >
              Admin Panel
            </button>
          )}
          <div className="pt-2 border-t border-[#E4E1D8] flex gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenBooking();
                }}
                className="w-full py-2.5 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg"
              >
                Reserve Date
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="flex-1 py-2.5 border border-[#D4CFC3] bg-white text-[#141817] text-xs font-medium rounded-lg"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="flex-1 py-2.5 bg-[#1B4D3E] text-white text-xs font-medium rounded-lg"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
