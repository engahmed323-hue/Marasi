import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Language, UI_COPY } from '../data/marasiData';

interface HeaderProps {
  lang: Language;
  logoSrc: string;
  companyName: string;
  shortName: string;
  onRequestQuote: () => void;
}

export function Header({
  lang,
  logoSrc,
  companyName,
  shortName,
  onRequestQuote,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#activity', label: UI_COPY.nav.activity[lang] },
    { href: '#services', label: UI_COPY.nav.services[lang] },
    { href: '#supplies', label: UI_COPY.nav.supplies[lang] },
    { href: '#company', label: UI_COPY.nav.company[lang] },
    { href: '#contact', label: UI_COPY.nav.contact[lang] },
  ];

  const handleLinkClick = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#DCE2EA] bg-[#F6F7F9]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand mark */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B38A42]"
        >
          <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#DCE2EA] bg-[#F6F7F9]">
            <img
              src={logoSrc}
              alt={companyName}
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.52] object-cover object-[50%_24%] mix-blend-multiply"
            />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#0E2235] whitespace-nowrap shrink-0">
            {shortName}
          </span>
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
          className="hidden items-center gap-7 md:flex"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative whitespace-nowrap shrink-0 text-sm font-medium text-[#3D5161] transition-colors duration-150 hover:text-[#0E2235] after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:origin-center after:scale-x-0 after:bg-[#B38A42] after:transition-transform after:duration-200 hover:after:scale-x-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B38A42]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary CTA action */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={onRequestQuote}
            className="hidden min-h-[40px] cursor-pointer whitespace-nowrap shrink-0 rounded-md bg-[#0E2235] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1A3856] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B38A42] sm:inline-flex sm:items-center sm:justify-center"
          >
            {UI_COPY.nav.cta[lang]}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={lang === 'ar' ? 'فتح القائمة' : 'Toggle menu'}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#DCE2EA] bg-white text-[#0E2235] transition-colors hover:bg-[#EEF1F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B38A42] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#DCE2EA] bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleLinkClick}
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-[#172636] transition-colors hover:bg-[#F6F7F9]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onRequestQuote();
              }}
              className="mt-2 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md bg-[#0E2235] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1A3856]"
            >
              {UI_COPY.nav.cta[lang]}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
