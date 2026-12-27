"use client";

import Link from "next/link";
import { useViewMode } from "@/components/ViewModeProvider"; // OC — read/toggle user-only view mode

export default function Navbar({ onOpenAi }) {
  const { isUserOnly, setMode } = useViewMode(); // OC — current view mode and setter
  return (
    <header className="sticky top-0 z-30 border-b border-[#e4e6dc] bg-white/95 backdrop-blur">
      {/* OC — start: user-only / admin toggle bar */}
      <div className="border-b border-[#e4e6dc] bg-[#102921] text-white"> {/* OC — top toggle strip */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8"> {/* OC */}
          <p className="text-[11px] font-medium text-[#cfe0d6] sm:text-xs"> {/* OC — current mode description */}
            {/* OC — old: {isUserOnly ? "User-only view · browse & view profiles (read-only)" : "Admin view · create and edit drivers enabled"} ; delete this line after review manually */}
            {isUserOnly ? "Learners view · browse & view instructor profiles (read-only)" : "Drivers view · create and edit driver profiles enabled"} {/* OC — learners/drivers labels */}
          </p> {/* OC */}
          <div role="group" aria-label="View mode toggle" className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 p-0.5 text-[11px] font-semibold sm:text-xs"> {/* OC — mode toggle */}
            <button
              type="button"
              onClick={() => setMode("user")} // OC
              aria-pressed={isUserOnly} // OC
              className={`rounded-md px-2.5 py-1 transition ${isUserOnly ? "bg-[#d5f267] text-[#102921]" : "text-white/80 hover:bg-white/10 hover:text-white"}`} // OC
            >
              {/* OC — old label: User only; delete this line after review manually */}
              Learners {/* OC — renamed from User only */}
            </button>
            <button
              type="button"
              onClick={() => setMode("admin")} // OC
              aria-pressed={!isUserOnly} // OC
              className={`rounded-md px-2.5 py-1 transition ${!isUserOnly ? "bg-[#d5f267] text-[#102921]" : "text-white/80 hover:bg-white/10 hover:text-white"}`} // OC
            >
              {/* OC — old label: Admin; delete this line after review manually */}
              Drivers {/* OC — renamed from Admin */}
            </button>
          </div>
        </div>
      </div>
      {/* OC — end: user-only / admin toggle bar */}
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

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/#find-instructor"
            className="hidden text-xs font-medium text-[#2c4239] transition hover:text-[#102921] sm:inline sm:text-sm"
          >
            Find an instructor
          </Link>
          {!isUserOnly && ( // OC — hide create driver link in user-only mode
            <Link
              href="/drivers/create"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#102921] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#193d31] sm:text-sm"
            >
              <span aria-hidden="true">+</span>
              Create Driver
            </Link>
          )} {/* OC — end hide create driver link */}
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
