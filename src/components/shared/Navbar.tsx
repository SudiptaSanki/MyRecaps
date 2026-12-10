import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Menu, X } from 'lucide-react';

export function Navbar() {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { href: '/#templates', label: 'Templates' },
    { href: '/studio', label: 'Studio' },
    { href: '/privacy', label: 'Privacy' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F1EEE7]/95 backdrop-blur-sm border-b border-[rgba(18,18,17,0.14)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 text-[#121211] no-underline group">
          <span
            className="w-7 h-7 bg-[#121211] flex items-center justify-center relative shrink-0"
            aria-hidden="true"
          >
            <span className="absolute top-0.5 left-0.5 w-1.5 h-1.5 border-t-2 border-l-2 border-[#FF4A12]" />
            <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 border-t-2 border-r-2 border-[#FF4A12]" />
            <span className="absolute bottom-0.5 left-0.5 w-1.5 h-1.5 border-b-2 border-l-2 border-[#FF4A12]" />
            <span className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 border-b-2 border-r-2 border-[#FF4A12]" />
            <span className="text-[11px] font-bold font-mono-ui text-[#F1EEE7] leading-none">M</span>
          </span>
          <span className="font-semibold text-[16px] tracking-tight">My Recaps</span>
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = location === item.href;
            return item.href.startsWith('/#') ? (
              <a
                key={item.href}
                href={item.href}
                className="text-[14px] font-medium text-[#4B4944] hover:text-[#121211] transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[14px] font-medium transition-colors ${
                  active ? 'text-[#121211] underline underline-offset-4' : 'text-[#4B4944] hover:text-[#121211]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/create"
            className="btn-primary inline-flex items-center justify-center px-4 h-10 text-[14px] no-underline"
          >
            Create my recap
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden w-11 h-11 flex items-center justify-center border border-[rgba(18,18,17,0.2)] rounded-[6px] text-[#121211]"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={18} strokeWidth={1.75} /> : <Menu size={18} strokeWidth={1.75} />}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[rgba(18,18,17,0.14)] bg-[#F1EEE7] px-4 py-4 space-y-2">
          {navItems.map((item) =>
            item.href.startsWith('/#') ? (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center h-11 px-2 text-[15px] font-medium text-[#121211]"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center h-11 px-2 text-[15px] font-medium text-[#121211]"
              >
                {item.label}
              </Link>
            )
          )}
          <Link
            href="/create"
            onClick={() => setMenuOpen(false)}
            className="btn-primary w-full h-11 flex items-center justify-center text-[15px] no-underline mt-2"
          >
            Create my recap
          </Link>
        </div>
      )}
    </header>
  );
}
