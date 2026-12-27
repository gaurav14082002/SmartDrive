"use client"; // OC — floating Ask AI launcher is interactive

export default function AskAiLauncher({ onOpen, hidden = false }) { // OC — opens Ask AI drawer
  if (hidden) return null; // OC — hide launcher while Ask AI drawer is open

  return ( // OC
    <div className="oc-ai-float fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6"> {/* OC — floating window position */}
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open Ask AI Assistant — Want help to find a best instructor?"
        className="group relative flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-[#cfdcc0] bg-gradient-to-br from-white via-[#fbfdf8] to-[#e9f1df] p-2.5 pr-4 text-left shadow-[0_14px_38px_rgba(16,41,33,0.18),0_2px_8px_rgba(16,41,33,0.08)] transition duration-200 hover:-translate-y-0.5 hover:border-[#9fbd82] hover:shadow-[0_18px_46px_rgba(16,41,33,0.24)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#102921] focus-visible:ring-offset-2"
      >
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#183a2f] to-[#0b1d17] text-[#d5f267] shadow-[0_6px_16px_rgba(16,41,33,0.3)]"> {/* OC — sparkle icon badge */}
          <span className="oc-ai-ring pointer-events-none absolute -inset-0.5 rounded-2xl border-2 border-[#9cc46a]" aria-hidden="true" /> {/* OC — pulse ring */}
          <svg viewBox="0 0 20 20" className="relative h-5 w-5 fill-current" aria-hidden="true"> {/* OC */}
            <path d="M10 1.5l1.8 4.7 4.7 1.8-4.7 1.8L10 14.5l-1.8-4.7-4.7-1.8 4.7-1.8L10 1.5zm5.2 10.7l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" /> {/* OC */}
          </svg> {/* OC */}
        </span>
        <span className="min-w-0"> {/* OC */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6eedb] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#17362b]"> {/* OC */}
            Ask AI {/* OC */}
            <span className="h-1.5 w-1.5 rounded-full bg-[#7fb548] shadow-[0_0_0_2px_rgba(213,242,103,0.55)]" aria-hidden="true" /> {/* OC */}
          </span> {/* OC */}
          <span className="oc-ai-bubble mt-1 block text-xs font-semibold leading-snug text-[#102921] sm:text-sm"> {/* OC — pop-up label */}
            Want help to find a best instructor? {/* OC */}
          </span> {/* OC */}
        </span> {/* OC */}
        <span className="ml-1 hidden shrink-0 items-center justify-center rounded-full bg-[#102921] p-1.5 text-[#d5f267] shadow-sm transition group-hover:translate-x-0.5 group-hover:bg-[#193d31] sm:flex" aria-hidden="true"> {/* OC — arrow cue */}
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"> {/* OC */}
            <path d="M5 10h10M11 6l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" /> {/* OC */}
          </svg> {/* OC */}
        </span> {/* OC */}
      </button> {/* OC */}
      {/* OC — end floating Ask AI window */}
    </div>
  ); // OC
} // OC
