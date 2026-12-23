import React, { useEffect, useState } from 'react';
import type { PageId, RouteId } from '../../types/loanguard';
import { FLOW_STEPS, TOP_NAV } from '../../constants/navigation';

interface NavbarProps {
  currentPage: RouteId;
  onNavigate: (page: RouteId) => void;
  signedInUser?: string | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  signedInUser,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleGo = (id: PageId) => {
    onNavigate(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-[#FFFBF7]/85 backdrop-blur-xl border-b border-sand-border shadow-[0_10px_30px_-24px_rgba(63,28,14,0.8)]'
          : 'bg-[#FFFBF7]/60 backdrop-blur-md border-b border-sand-border/60'
      }`}
    >
      <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-[#E0A458]/60 to-transparent" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleGo('home')}
          className="group flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-caramel rounded-lg"
        >
          <span className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#C97A32] via-[#9A3412] to-[#3F1C0E] text-[#FFF3D1] flex items-center justify-center shadow-[0_8px_18px_-10px_rgba(122,59,29,0.95)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
            <span
              className="material-symbols-outlined text-[19px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              verified_user
            </span>
          </span>
          <span className="font-display font-extrabold text-lg tracking-tight text-espresso whitespace-nowrap">
            Loan<span className="text-caramel">Guard</span>
          </span>
        </button>

        {/* Links */}
        <nav className="hidden lg:flex items-center gap-1 text-sm font-medium">
          {TOP_NAV.map((item) => {
            const active = item.group.some((id) => id === currentPage);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGo(item.id)}
                className={`relative whitespace-nowrap shrink-0 px-3.5 py-2 rounded-lg transition-all duration-200 focus-visible:outline-2 focus-visible:outline-caramel ${
                  active
                    ? 'text-caramel font-semibold bg-caramel-soft/70'
                    : 'text-espresso-medium hover:text-caramel hover:bg-sand-elevated/70'
                }`}
              >
                {item.group.includes('profile') && signedInUser
                  ? signedInUser
                  : item.label}
                {active && (
                  <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-transparent via-caramel to-transparent" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleGo('settings')}
            aria-label="Settings"
            title="Settings"
            className="hidden sm:inline-flex p-2 rounded-xl border border-sand-border bg-sand-elevated text-espresso hover:text-caramel transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">tune</span>
          </button>

          <button
            type="button"
            onClick={() => handleGo('analyzer')}
            className="btn-gold btn-sheen btn-tactile group inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
          >
            <span>Check a Loan</span>
            <span className="material-symbols-outlined text-[16px] transition-transform duration-200 group-hover:translate-x-0.5">
              arrow_forward
            </span>
          </button>

          <button
            type="button"
            aria-label="Toggle step menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl border border-sand-border bg-sand-elevated text-espresso hover:text-caramel transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="panel-enter lg:hidden border-t border-sand-border bg-[#FFFBF7]/95 backdrop-blur-xl px-4 py-4">
          <div className="grid grid-cols-2 gap-2">
            {FLOW_STEPS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGo(item.id)}
                className={`btn-tactile px-3 py-2.5 rounded-lg text-left text-xs font-semibold ${
                  currentPage === item.id
                    ? 'bg-caramel text-[#FFFBF7] shadow-[0_8px_18px_-12px_rgba(122,59,29,1)]'
                    : 'bg-sand-elevated text-espresso hover:text-caramel'
                }`}
              >
                {item.menuLabel}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
