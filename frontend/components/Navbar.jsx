"use client";

import Link from "next/link";

export default function Navbar({ onOpenAi }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e4e6dc] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#102921] text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 19L9 5M19 19L15 5M12 7v2M12 12v2M12 17v2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="text-sm font-bold tracking-tight text-[#102921] sm:text-base">
            Car Driving School
          </span>
        </Link>

        <div className="flex items-center gap-4 sm:gap-5">
          <a
            href="/#find-instructor"
            className="text-xs font-medium text-[#2c4239] transition hover:text-[#102921] sm:text-sm"
          >
            Find an instructor
          </a>
          {onOpenAi && (
            <button
              type="button"
              onClick={onOpenAi}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e6eedb] px-3.5 py-2 text-xs font-semibold text-[#102921] transition hover:bg-[#d9e5c9] sm:text-sm"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M10 1.5l1.8 4.7 4.7 1.8-4.7 1.8L10 14.5l-1.8-4.7-4.7-1.8 4.7-1.8L10 1.5zm5.2 10.7l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" />
              </svg>
              Ask AI
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
