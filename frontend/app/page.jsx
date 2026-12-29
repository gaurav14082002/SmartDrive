"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import HeroIllustration from "@/components/HeroIllustration";
import AskAiDrawer from "@/components/AskAiDrawer";
import AskAiLauncher from "@/components/AskAiLauncher"; // OC — floating Ask AI launcher
import axios from "axios";
import {
  API_BASE,
  formatComfortLabel,
  formatTransmissionLabel,
  getDriverId,
  // getFeaturedReviewText,  // OC — profile description/featured quote removed from cards; delete this line after review manually
} from "@/lib/drivers";

const INITIAL_VISIBLE = 9; // OC — show 9 drivers on screen after refresh (3 columns x 3 rows)
const DEFAULT_CITIES = ["Faridabad", "Gurgaon", "Jaipur"];

let driversRequest = null; // OC — share in-flight /drivers request across React StrictMode double effect
function fetchDrivers() { // OC
  if (!driversRequest) { // OC
    driversRequest = axios
      .get(`${API_BASE}/drivers`)
      .then(({ data }) => (Array.isArray(data.drivers) ? data.drivers : []))
      .catch((err) => {
        const status = err.response?.status;
        throw new Error(
          status ? `Failed to load drivers (${status})` : err.message || "Failed to load drivers"
        );
      })
      .finally(() => { // OC
        driversRequest = null; // OC — reset so the next page refresh fetches fresh data
      }); // OC
  } // OC
  return driversRequest; // OC
} // OC

function DriverCard({ driver }) {
  const driverId = getDriverId(driver);
  const transmissionLabel = formatTransmissionLabel(driver.vehicle_types);
  const comfortLabel = formatComfortLabel(driver.comfort_preference);
  const languagesText = (driver.languages || []).join(", ") || "Hindi";
  // const quoteText = getFeaturedReviewText(driver);  // OC — replaced by base package block; delete this line after review manually

  return (
    <article className="flex h-full flex-col rounded-2xl border border-[#e4e6dc] bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      {/* Top header: Name + Area on left, Rating + Review count on right */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold tracking-tight text-[#102921]">
            {driver.name}
          </h3>
          {/* OC — old card location block showed only area or location; replaced to show location first (highlighted) then area; delete these lines after review manually
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0 fill-current text-slate-400" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M10 2a6 6 0 0 0-6 6c0 4.3 6 10 6 10s6-5.7 6-10a6 6 0 0 0-6-6zm0 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
                clipRule="evenodd"
              />
            </svg>
            <span>{driver.area || driver.location}</span>
          </p>
          */}
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"> {/* OC — location first, highlighted, then area */}
            <span className="inline-flex items-center gap-1 rounded-md bg-[#e6eedb] px-2 py-0.5 text-[11px] font-semibold text-[#17362b]"> {/* OC — highlighted location */}
              <svg viewBox="0 0 20 20" className="h-3 w-3 shrink-0 fill-current" aria-hidden="true"> {/* OC */}
                <path fillRule="evenodd" d="M10 2a6 6 0 0 0-6 6c0 4.3 6 10 6 10s6-5.7 6-10a6 6 0 0 0-6-6zm0 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" clipRule="evenodd" /> {/* OC */}
              </svg> {/* OC */}
              {driver.location || "Location not set"} {/* OC */}
            </span> {/* OC */}
            {driver.area && <span className="text-xs text-slate-500">{driver.area}</span>} {/* OC — area right after location */}
          </p> {/* OC */}
        </div>

        <div className="shrink-0 text-right">
          <p className="inline-flex items-center gap-1 text-sm font-bold text-[#102921]">
            <span className="text-amber-500">★</span>
            <span>{Number(driver.rating || 0).toFixed(1)}</span>
          </p>
          <p className="text-[11px] text-slate-500">
            {driver.reviews_count || 0} reviews
          </p>
        </div>
      </div>

      {/* Pills: Experience + Transmission */}
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-md bg-[#e6eedb] px-2.5 py-1 text-xs font-medium text-[#17362b]">
          {driver.experience_years || 0} yrs experience
        </span>
        <span className="rounded-md bg-[#e6eedb] px-2.5 py-1 text-xs font-medium text-[#17362b]">
          {transmissionLabel}
        </span>
      </div>

      {/* Languages & Comfort preference */}
      <p className="mt-3 text-xs text-slate-600">
        {languagesText} · {comfortLabel}
      </p>

      {/* OC — old description/review quote box removed from cards; replaced by base package box below; delete these lines after review manually
      <div className="mt-3.5 rounded-xl bg-[#f4f3ec] p-3.5">
        <p className="line-clamp-3 text-xs leading-5 text-[#2d3e37]">
          {quoteText}
        </p>
      </div>
      */}
      {/* Base package (shown directly on instructor card) */}
      <div className="mt-3.5 rounded-xl bg-[#f4f3ec] px-3.5 py-3"> {/* OC — base package now visible on listing card */}
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500"> {/* OC */}
          Base package {/* OC */}
        </p> {/* OC */}
        <p className="mt-1 text-xs font-semibold leading-5 text-[#102921]"> {/* OC */}
          {driver.base_package || "Custom package"} {/* OC */}
        </p> {/* OC */}
      </div> {/* OC */}

      {/* Action button */}
      <div className="mt-auto pt-4">
        {driverId ? (
          <Link
            href={`/drivers/${driverId}`}
            className="flex w-full items-center justify-between rounded-xl border border-[#d6dad0] bg-white px-4 py-2.5 text-xs font-semibold text-[#102921] transition hover:border-[#102921] hover:bg-[#102921] hover:text-white"
          >
            <span>View profile</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span className="flex w-full items-center justify-between rounded-xl border border-[#e4e6dc] bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-400">
            <span>View profile</span>
            <span aria-hidden="true">→</span>
          </span>
        )}
      </div>
    </article>
  );
}

export default function Home() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiOpen, setAiOpen] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All");
  const [minRating, setMinRating] = useState("All");
  const [comfort, setComfort] = useState("All");
  const [sortBy, setSortBy] = useState("rating_desc");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  useEffect(() => {
    let mounted = true;
    async function loadDrivers() {
      setLoading(true);
      setError("");
      try {
        // const res = await fetch(`${API_BASE}/drivers`, { cache: "no-store" });  // OC — moved into shared fetchDrivers(); delete this line after review manually
        // if (!res.ok) throw new Error(`Failed to load drivers (${res.status})`);  // OC — moved into shared fetchDrivers(); delete this line after review manually
        // const data = await res.json();  // OC — moved into shared fetchDrivers(); delete this line after review manually
        // if (mounted) setDrivers(Array.isArray(data.drivers) ? data.drivers : []);  // OC — moved into shared fetchDrivers(); delete this line after review manually
        const driverList = await fetchDrivers(); // OC — deduped in-flight request
        if (mounted) setDrivers(driverList); // OC
      } catch (err) {
        if (mounted) setError(err.message || "Could not load instructors.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadDrivers();
    return () => {
      mounted = false;
    };
  }, []);

  const availableCities = useMemo(() => {
    const citySet = new Set(DEFAULT_CITIES);
    drivers.forEach((d) => {
      if (d.location) citySet.add(d.location);
    });
    return Array.from(citySet);
  }, [drivers]);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = drivers.filter((d) => d.is_active !== false);

    if (location !== "All") {
      list = list.filter(
        (d) => (d.location || "").toLowerCase() === location.toLowerCase()
      );
    }
    if (minRating !== "All") {
      const min = Number(minRating);
      list = list.filter((d) => Number(d.rating || 0) >= min);
    }
    if (comfort !== "All") {
      list = list.filter((d) =>
        (d.comfort_preference || [])
          .map((x) => x.toLowerCase())
          .includes(comfort.toLowerCase())
      );
    }
    if (q) {
      list = list.filter((d) => {
        const hay = [
          d.name,
          d.area,
          d.location,
          // d.description,  // OC — profile description removed from search; delete this line after review manually
          ...(d.languages || []),
          ...(d.vehicle_types || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    list.sort((a, b) => {
      if (sortBy === "rating_desc") {
        return (
          (b.rating || 0) - (a.rating || 0) ||
          (b.reviews_count || 0) - (a.reviews_count || 0)
        );
      }
      if (sortBy === "reviews_desc") {
        return (
          (b.reviews_count || 0) - (a.reviews_count || 0) ||
          (b.rating || 0) - (a.rating || 0)
        );
      }
      if (sortBy === "experience_desc") {
        return (b.experience_years || 0) - (a.experience_years || 0);
      }
      if (sortBy === "name_asc") {
        return (a.name || "").localeCompare(b.name || "");
      }
      return 0;
    });

    return list;
  }, [drivers, location, minRating, comfort, search, sortBy]);

  const visibleDrivers = filteredDrivers.slice(0, visibleCount);
  const hasMore = visibleCount < filteredDrivers.length;

  const activeChips = useMemo(() => {
    const chips = [];
    if (location !== "All") chips.push(`City: ${location}`);
    if (minRating !== "All") chips.push(`Rating: ${minRating}+ ★`);
    if (comfort !== "All") {
      chips.push(`Preference: ${comfort === "ladies" ? "Ladies" : "Gents"}`);
    }
    if (search.trim()) chips.push(`Search: “${search.trim()}”`);
    return chips;
  }, [location, minRating, comfort, search]);

  function resetFilters() {
    setLocation("All");
    setMinRating("All");
    setComfort("All");
    setSearch("");
    setSortBy("rating_desc");
    setVisibleCount(INITIAL_VISIBLE);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    setVisibleCount(INITIAL_VISIBLE);
    const resultsEl = document.getElementById("instructor-results");
    resultsEl?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]">
      <Navbar onOpenAi={() => setAiOpen(true)} />

      {/* Dark Forest Green Hero */}
      <section className="bg-[#102921] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-14">
          <div className="lg:col-span-6">
            <span className="inline-block rounded-full bg-[#1a382f] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#b7da77]">
              Learn to drive, your way
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Find the right
              <span className="block text-[#d5f267]">driving instructor.</span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-6 text-[#b5c7bf] sm:text-base">
              Compare local instructors by reviews, experience and the way you learn best.
            </p>

            <div className="mt-6">
              <a
                href="#find-instructor"
                className="inline-flex items-center gap-2 rounded-lg bg-[#d5f267] px-5 py-2.5 text-sm font-semibold text-[#102921] transition hover:bg-[#c6e651]"
              >
                Browse instructors <span aria-hidden="true">→</span>
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#b5c7bf]">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#d5f267]">✓</span> Learner reviews
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#d5f267]">✓</span> Comfort filters
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#d5f267]">✓</span> Manual &amp; automatic
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Search & Filter Card */}
      <section id="find-instructor" className="mx-auto w-full max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSearchSubmit}
          className="rounded-2xl border border-[#e4e6dc] bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
            <h2 className="text-sm font-bold text-[#102921]">
              Find an instructor
            </h2>
            <p className="text-xs text-slate-500">
              Search by name, area or language
            </p>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_175px_150px_175px_auto]">
            {/* Search box */}
            <div className="relative">
              <svg
                viewBox="0 0 20 20"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.5 13.5L17 17" strokeLinecap="round" />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(INITIAL_VISIBLE);
                }}
                placeholder="Try a name, area or language"
                className="w-full rounded-xl border border-[#d6dad0] bg-white py-2.5 pr-3 pl-9 text-xs text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921] sm:text-sm"
              />
            </div>

            {/* City / Location */}
            <div className="relative">
              <svg
                viewBox="0 0 20 20"
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 2a6 6 0 0 0-6 6c0 4.3 6 10 6 10s6-5.7 6-10a6 6 0 0 0-6-6zm0 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
                  clipRule="evenodd"
                />
              </svg>
              <select
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setVisibleCount(INITIAL_VISIBLE);
                }}
                aria-label="City or Location"
                className="w-full rounded-xl border border-[#d6dad0] bg-white py-2.5 pr-3 pl-9 text-xs text-[#102921] outline-none focus:border-[#102921] sm:text-sm"
              >
                <option value="All">All cities</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* Minimum rating */}
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              aria-label="Minimum rating"
              className="w-full rounded-xl border border-[#d6dad0] bg-white px-3 py-2.5 text-xs text-[#102921] outline-none focus:border-[#102921] sm:text-sm"
            >
              <option value="All">Any rating</option>
              <option value="4.5">4.5 ★ &amp; above</option>
              <option value="4.0">4.0 ★ &amp; above</option>
              <option value="3.5">3.5 ★ &amp; above</option>
            </select>

            {/* Comfort preference */}
            <select
              value={comfort}
              onChange={(e) => {
                setComfort(e.target.value);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              aria-label="Comfort preference"
              className="w-full rounded-xl border border-[#d6dad0] bg-white px-3 py-2.5 text-xs text-[#102921] outline-none focus:border-[#102921] sm:text-sm"
            >
              <option value="All">Any preference</option>
              <option value="ladies">Ladies</option>
              <option value="gents">Gents</option>
            </select>

            {/* Primary CTA */}
            <button
              type="submit"
              className="rounded-xl bg-[#102921] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193d31] sm:text-sm"
            >
              Search instructors
            </button>
          </div>

          {activeChips.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full bg-[#e6eedb] px-3 py-1 text-xs font-medium text-[#17362b]"
                >
                  {chip}
                </span>
              ))}
              <button
                type="button"
                onClick={resetFilters}
                className="ml-1 text-xs font-semibold text-[#102921] hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}
        </form>
      </section>

      {/* Instructor Results */}
      <main
        id="instructor-results"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#102921] sm:text-3xl">
              {location === "All"
                ? "Instructors near you"
                : `Instructors in ${location}`}
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {filteredDrivers.length}{" "}
              {filteredDrivers.length === 1 ? "instructor" : "instructors"} found
            </p>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort instructors"
            className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2 text-xs font-medium text-[#102921] outline-none focus:border-[#102921] sm:w-44 sm:text-sm"
          >
            <option value="rating_desc">Top rated</option>
            <option value="reviews_desc">Most reviews</option>
            <option value="experience_desc">Most experienced</option>
            <option value="name_asc">Name (A–Z)</option>
          </select>
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: INITIAL_VISIBLE }).map((_, idx) => ( // OC — match 9 initial cards in loading skeleton
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border border-[#e4e6dc] bg-white p-5"
              >
                <div className="flex justify-between">
                  <div className="space-y-2">
                    <div className="h-4 w-32 rounded bg-slate-200" />
                    <div className="h-3 w-20 rounded bg-slate-100" />
                  </div>
                  <div className="h-4 w-12 rounded bg-slate-200" />
                </div>
                <div className="mt-5 flex gap-2">
                  <div className="h-6 w-24 rounded-md bg-[#e6eedb]" />
                  <div className="h-6 w-28 rounded-md bg-[#e6eedb]" />
                </div>
                <div className="mt-4 h-20 rounded-xl bg-[#f4f3ec]" />
                <div className="mt-5 h-9 rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        )}

        {/* API / CORS Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
            <p className="font-semibold">Could not load instructors</p>
            <p className="mt-1 text-sm">{error}</p>
            <p className="mt-2 text-xs text-rose-700">
              Make sure the FastAPI server is running at{" "}
              <code className="rounded bg-rose-100 px-1.5 py-0.5">{API_BASE}</code>{" "}
              and CORS is enabled.
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredDrivers.length === 0 && (
          <div className="rounded-2xl border border-[#e4e6dc] bg-white p-10 text-center">
            <h3 className="text-base font-semibold text-[#102921]">
              No instructors found
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Try changing the city, rating, or comfort preference filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-[#102921] px-4 py-2 text-xs font-semibold text-white hover:bg-[#193d31]"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* 3-Column Cards Grid */}
        {!loading && !error && visibleDrivers.length > 0 && (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visibleDrivers.map((driver) => (
                <DriverCard
                  key={getDriverId(driver) || `${driver.name}-${driver.phone_number}`}
                  driver={driver}
                />
              ))}
            </div>

            {hasMore && (
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 6)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#d6dad0] bg-white px-5 py-2.5 text-xs font-semibold text-[#102921] shadow-xs transition hover:border-[#102921]"
                >
                  Show more instructors <span aria-hidden="true">⌄</span>
                </button>
              </div>
            )}
          </>
        )}

        {/* Need help choosing? Ask AI Banner */}
        <section className="mt-10 rounded-2xl bg-[#e6eedb] px-6 py-5">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/70 text-[#102921]">
                <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M10 1.5l1.8 4.7 4.7 1.8-4.7 1.8L10 14.5l-1.8-4.7-4.7-1.8 4.7-1.8L10 1.5zm5.2 10.7l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" />
                </svg>
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#102921]">
                  Need help choosing?
                </h3>
                <p className="mt-0.5 text-xs text-[#3b5248]">
                  Ask for a shortlist based on your location, language and comfort preferences.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#102921] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193d31]"
            >
              Ask AI <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      </main>

      {/* Dark Footer */}
      <footer className="mt-auto bg-[#102921] text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="font-semibold">Car Driving School</p>
          <p className="text-[#9db5ac]">{availableCities.join(" · ")}</p>
        </div>
      </footer>

      <AskAiLauncher onOpen={() => setAiOpen(true)} hidden={aiOpen} /> {/* OC — floating Ask AI button opens side drawer */}

      <AskAiDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        drivers={drivers}
        activeFilters={{ location, minRating, comfort }}
      />
    </div>
  );
}
