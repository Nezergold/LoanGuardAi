import React from 'react';
import type { PageId } from '../../types/loanguard';
import { FOOTER_LINKS } from '../../constants/navigation';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const go = (page: PageId) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative w-full mt-16 overflow-hidden bg-gradient-to-b from-[#241610] to-[#150C08] text-[#DFCCB8]">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E0A458]/60 to-transparent" aria-hidden="true" />
      <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-[520px] h-[220px] rounded-full bg-[#E0A458]/10 blur-3xl" aria-hidden="true" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col lg:flex-row items-center justify-between gap-6 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#C97A32] to-[#3F1C0E] text-[#FFF3D1] flex items-center justify-center">
            <span
              className="material-symbols-outlined text-[15px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              verified_user
            </span>
          </span>
          <span className="font-display font-bold text-[#FFFBF7]">LoanGuard</span>
          <span aria-hidden="true" className="text-[#8A6E5A]">·</span>
          <span>Consumer credit risk indicators, not legal advice.</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-medium">
          {FOOTER_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              className="whitespace-nowrap transition-colors hover:text-[#F2C879]"
            >
              {link.label}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
};
