"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatComfortLabel, getDriverId } from "@/lib/drivers";

const QUICK_PROMPTS = [
  "Best rated instructor for a nervous beginner",
  "Comfortable with ladies and speaks Hindi",
  "Experienced automatic car instructor",
];

export default function AskAiDrawer({
  open,
  onClose,
  drivers,
  activeFilters,
}) {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  const recommendations = useMemo(() => {
    const q = submittedQuery.trim().toLowerCase();
    let list = [...drivers];

    if (activeFilters.location !== "All") {
      list = list.filter(
        (d) => (d.location || "").toLowerCase() === activeFilters.location.toLowerCase()
      );
    }
    if (activeFilters.comfort !== "All") {
      list = list.filter((d) =>
        (d.comfort_preference || [])
          .map((c) => c.toLowerCase())
          .includes(activeFilters.comfort.toLowerCase())
      );
    }
    if (q) {
      const terms = q.split(/\s+/).filter((t) => t.length > 2);
      const scored = list.map((d) => {
        const text = [
          d.name,
          d.location,
          d.area,
          d.description,
          ...(d.languages || []),
          ...(d.vehicle_types || []),
          ...(d.comfort_preference || []),
          ...(d.reviews || []).map((r) => r.comment),
        ]
          .join(" ")
          .toLowerCase();
        const matches = terms.reduce((acc, term) => acc + (text.includes(term) ? 1 : 0), 0);
        return { driver: d, matches };
      });
      scored.sort(
        (a, b) =>
          b.matches - a.matches ||
          (b.driver.rating || 0) - (a.driver.rating || 0)
      );
      return scored.slice(0, 3).map((s) => s.driver);
    }

    return list
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 3);
  }, [drivers, activeFilters, submittedQuery]);

  if (!open) return null;

  function handleSubmit(e) {
    e.preventDefault();
    setSubmittedQuery(query);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#e4e6dc] bg-[#f6f6ef] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e4e6dc] bg-white px-5 py-4">
          <div>
            <p className="text-sm font-bold text-[#102921]">Ask AI Assistant</p>
            <p className="text-xs text-slate-500">
              Uses your active filters as context
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="rounded-xl border border-[#d6e2c5] bg-[#e6eedb] p-3.5 text-xs leading-5 text-[#17352b]">
            Tell me what you need—location, ladies/gents comfort, manual/automatic, or beginner patience—and I’ll shortlist matching instructors.
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuery(prompt);
                  setSubmittedQuery(prompt);
                }}
                className="rounded-full border border-[#d9ddd2] bg-white px-3 py-1 text-xs text-[#253b33] hover:border-[#102921]"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="space-y-3 pt-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {submittedQuery ? "Best matches for your request" : "Top shortlisted instructors"}
            </p>
            {recommendations.map((driver) => {
              const id = getDriverId(driver);
              return (
                <div
                  key={id || driver.name}
                  className="rounded-xl border border-[#e4e6dc] bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#102921]">{driver.name}</p>
                      <p className="text-xs text-slate-500">
                        {driver.area ? `${driver.area}, ` : ""}
                        {driver.location}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-amber-600">
                      ★ {Number(driver.rating || 0).toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    {driver.experience_years || 0} yrs exp · {formatComfortLabel(driver.comfort_preference)}
                  </p>
                  {id && (
                    <Link
                      href={`/drivers/${id}`}
                      onClick={onClose}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#102921] hover:underline"
                    >
                      View full profile →
                    </Link>
                  )}
                </div>
              );
            })}
            {recommendations.length === 0 && (
              <p className="text-xs text-slate-500">
                No instructors match your current city/comfort filters.
              </p>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-[#e4e6dc] bg-white p-4"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. Patient lady-friendly instructor in Sector 15"
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs text-[#102921] outline-none focus:border-[#102921]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#102921] px-4 py-2 text-xs font-semibold text-white hover:bg-[#193b30]"
            >
              Ask
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
