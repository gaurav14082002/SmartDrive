"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useViewMode } from "@/components/ViewModeProvider"; // OC — block create form in user-only view
import { API_BASE, getDriverId } from "@/lib/drivers";

const CITY_SUGGESTIONS = ["Faridabad", "Gurgaon", "Jaipur", "Delhi", "Noida"];
const COMFORT_OPTIONS = [
  { value: "ladies", label: "Ladies" },
  { value: "gents", label: "Gents" },
];
const LANGUAGE_OPTIONS = ["Hindi", "English", "Punjabi", "Haryanvi"];
const VEHICLE_OPTIONS = ["Manual", "Automatic"];
const PACKAGE_DISTANCES = [
  { key: "7 km", placeholder: "e.g. 3500" },
  { key: "10 km", placeholder: "e.g. 4500" },
  { key: "15 km", placeholder: "e.g. 6000" },
];

const INITIAL_FORM = {
  name: "",
  location: "",
  area: "",
  phone_number: "",
  experience_years: "",
  package_prices: {
    "7 km": "",
    "10 km": "",
    "15 km": "",
  },
  // description: "",  // OC — profile description field removed from create form; delete this line after review manually
  comfort_preference: ["ladies", "gents"],
  languages: ["Hindi"],
  extra_languages: "",
  vehicle_types: ["Manual"],
  is_active: true,
};

function formatBasePackage(packagePrices = {}) {
  const parts = [];
  for (const { key } of PACKAGE_DISTANCES) {
    const raw = (packagePrices[key] || "").trim();
    if (!raw) continue;
    const amount = Number(raw);
    if (!Number.isNaN(amount) && amount >= 0) {
      parts.push(`${key} - ₹${amount.toLocaleString("en-IN")}`);
    }
  }
  return parts.join(" | ");
}

function parseErrorDetail(detail, status) {
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        const field = Array.isArray(item.loc)
          ? item.loc.filter((part) => part !== "body").join(".")
          : "";
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .filter(Boolean)
      .join(" · ");
  }
  return `Failed to create driver (${status})`;
}

function mergeUniqueValues(selected, extraText) {
  const extras = extraText
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const seen = new Set();
  const result = [];

  for (const item of [...selected, ...extras]) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  return result;
}

export default function CreateDriverPage() {
  const { isUserOnly } = useViewMode(); // OC — user-only mode blocks create driver UI
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdDriver, setCreatedDriver] = useState(null);
  const [copied, setCopied] = useState(false);

  if (isUserOnly) { // OC — render read-only notice instead of create form
    return ( // OC
      <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]"> {/* OC */}
        <Navbar /> {/* OC */}
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8"> {/* OC */}
          <div className="rounded-2xl border border-[#e4e6dc] bg-white p-8 text-center shadow-xs"> {/* OC */}
            <span className="inline-block rounded-full bg-[#e6eedb] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#17362b]"> {/* OC */}
              {/* OC — old badge: User-only view; delete this line after review manually */}
              Learners view {/* OC — renamed from User-only view */}
            </span> {/* OC */}
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#102921]"> {/* OC */}
              Creating drivers is disabled {/* OC */}
            </h1> {/* OC */}
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600"> {/* OC */}
              You are in Learners (view-only) mode. Browse instructors and view their profiles; create and edit controls are hidden. {/* OC */}
            </p> {/* OC */}
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#102921] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193d31] sm:text-sm"
            >
              ← Browse instructors {/* OC */}
            </Link>
          </div> {/* OC */}
        </main> {/* OC */}
      </div> // OC
    ); // OC
  } // OC

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updatePackagePrice(distanceKey, value) {
    setForm((prev) => ({
      ...prev,
      package_prices: {
        ...prev.package_prices,
        [distanceKey]: value,
      },
    }));
  }

  function toggleArrayValue(field, value) {
    setForm((prev) => {
      const current = prev[field];
      const exists = current.includes(value);
      return {
        ...prev,
        [field]: exists
          ? current.filter((item) => item !== value)
          : [...current, value],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = form.name.trim();
    const trimmedLocation = form.location.trim();

    if (!trimmedName) {
      setError("Please enter the driver's full name.");
      return;
    }
    if (!trimmedLocation) {
      setError("Please enter a city / location.");
      return;
    }

    const parsedExperience =
      form.experience_years === "" ? 0 : Number.parseInt(form.experience_years, 10);
    if (Number.isNaN(parsedExperience) || parsedExperience < 0) {
      setError("Experience years must be 0 or a positive number.");
      return;
    }

    if (form.vehicle_types.length === 0) {
      setError("Please select at least one vehicle type (Manual or Automatic).");
      return;
    }

    for (const { key } of PACKAGE_DISTANCES) {
      const raw = (form.package_prices?.[key] || "").trim();
      if (raw !== "") {
        const amount = Number(raw);
        if (Number.isNaN(amount) || amount < 0) {
          setError(`Package amount for ${key} must be 0 or a positive number.`);
          return;
        }
      }
    }

    const languages = mergeUniqueValues(form.languages, form.extra_languages);
    const basePackage = formatBasePackage(form.package_prices);

    const payload = {
      name: trimmedName,
      location: trimmedLocation,
      area: form.area.trim(),
      phone_number: form.phone_number.trim(),
      experience_years: parsedExperience,
      base_package: basePackage,
      // description: form.description.trim(),  // OC — profile description field removed from create payload; delete this line after review manually
      comfort_preference: form.comfort_preference,
      languages: languages.length > 0 ? languages : ["Hindi"],
      vehicle_types: form.vehicle_types,
      is_active: form.is_active,
    };

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/drivers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(parseErrorDetail(data?.detail, res.status));
      }

      setCreatedDriver(data);
      setCopied(false);
    } catch (err) {
      setError(
        err?.message || "Could not create driver. Check if the backend server is running."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setForm(INITIAL_FORM);
    setCreatedDriver(null);
    setError("");
    setCopied(false);
  }

  async function handleCopyId(driverId) {
    try {
      await navigator.clipboard.writeText(driverId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const createdDriverId = getDriverId(createdDriver);
  const basePackagePreview = formatBasePackage(form.package_prices);

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102921] hover:underline"
        >
          ← Back to all instructors
        </Link>

        <div className="mt-5">
          <span className="inline-block rounded-full bg-[#e6eedb] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#17362b]">
            Instructor onboarding
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#102921] sm:text-4xl">
            Create driver profile
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Register a new driving instructor and generate their profile ID. This submits
            directly to <code className="rounded bg-[#e6eedb] px-1.5 py-0.5 text-xs">POST /drivers</code>.
          </p>
        </div>

        {createdDriver ? (
          <section className="mt-6 rounded-2xl border border-[#cddab8] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d5f267] text-lg font-bold text-[#102921]">
                ✓
              </span>
              <div>
                <h2 className="text-xl font-bold text-[#102921]">
                  Driver ID created successfully
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  <strong>{createdDriver.name}</strong> has been added for{" "}
                  <strong>{createdDriver.location}</strong>
                  {createdDriver.area ? ` (${createdDriver.area})` : ""}.
                </p>
              </div>
            </div>

            {createdDriverId && (
              <div className="mt-5 rounded-xl bg-[#f4f3ec] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Generated Driver ID
                </p>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                  <code className="break-all text-sm font-bold text-[#102921]">
                    {createdDriverId}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyId(createdDriverId)}
                    className="rounded-lg border border-[#d6dad0] bg-white px-3 py-1.5 text-xs font-semibold text-[#102921] transition hover:border-[#102921]"
                  >
                    {copied ? "Copied!" : "Copy ID"}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {createdDriverId && (
                <Link
                  href={`/drivers/${createdDriverId}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#102921] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193d31] sm:text-sm"
                >
                  View driver profile →
                </Link>
              )}
              <Link
                href="/"
                className="inline-flex items-center rounded-xl border border-[#d6dad0] bg-white px-5 py-2.5 text-xs font-semibold text-[#102921] transition hover:border-[#102921] sm:text-sm"
              >
                Browse all drivers
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center rounded-xl bg-[#e6eedb] px-5 py-2.5 text-xs font-semibold text-[#102921] transition hover:bg-[#d9e5c9] sm:text-sm"
              >
                Create another driver
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-6 rounded-2xl border border-[#e4e6dc] bg-white p-6 shadow-xs sm:p-8"
          >
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 sm:text-sm">
                <p className="font-semibold">Could not create driver</p>
                <p className="mt-0.5">{error}</p>
              </div>
            )}

            {/* Basic details */}
            <div>
              <h2 className="text-sm font-bold text-[#102921]">Basic details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="driver-name"
                    className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                  >
                    Full name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="driver-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="driver-location"
                    className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                  >
                    City / Location <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="driver-location"
                    type="text"
                    list="city-suggestions"
                    required
                    value={form.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    placeholder="e.g. Faridabad"
                    className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                  />
                  <datalist id="city-suggestions">
                    {CITY_SUGGESTIONS.map((city) => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="driver-area"
                    className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                  >
                    Area / Locality
                  </label>
                  <input
                    id="driver-area"
                    type="text"
                    value={form.area}
                    onChange={(e) => updateField("area", e.target.value)}
                    placeholder="e.g. Sector 15"
                    className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="driver-phone"
                    className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                  >
                    Phone number
                  </label>
                  <input
                    id="driver-phone"
                    type="tel"
                    value={form.phone_number}
                    onChange={(e) => updateField("phone_number", e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="driver-experience"
                    className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                  >
                    Experience (years)
                  </label>
                  <input
                    id="driver-experience"
                    type="number"
                    min="0"
                    step="1"
                    value={form.experience_years}
                    onChange={(e) => updateField("experience_years", e.target.value)}
                    placeholder="e.g. 8"
                    className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                  />
                </div>
              </div>

              <div className="mt-5">
                <p className="mb-2 text-xs font-semibold text-[#2d3e37]">
                  Base package (enter amount for each distance)
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {PACKAGE_DISTANCES.map(({ key, placeholder }) => (
                    <div
                      key={key}
                      className="rounded-xl border border-[#d6dad0] bg-[#fafaf6] p-3"
                    >
                      <label
                        htmlFor={`driver-pkg-${key.replace(" ", "-")}`}
                        className="mb-1.5 block text-xs font-bold text-[#102921]"
                      >
                        {key}
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-slate-500">
                          ₹
                        </span>
                        <input
                          id={`driver-pkg-${key.replace(" ", "-")}`}
                          type="number"
                          min="0"
                          step="1"
                          value={form.package_prices?.[key] || ""}
                          onChange={(e) => updatePackagePrice(key, e.target.value)}
                          placeholder={placeholder}
                          className="w-full rounded-lg border border-[#d6dad0] bg-white py-2 pr-3 pl-7 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {basePackagePreview && (
                  <p className="mt-2 text-[11px] text-[#3b5248]">
                    Will be saved as:{" "}
                    <span className="font-semibold text-[#102921]">
                      {basePackagePreview}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Preferences */}
            <div className="border-t border-[#eceee6] pt-6">
              <h2 className="text-sm font-bold text-[#102921]">
                Teaching preferences
              </h2>

              <div className="mt-4 space-y-5">
                {/* Comfort preference */}
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#2d3e37]">
                    Comfort preference
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {COMFORT_OPTIONS.map((option) => {
                      const active = form.comfort_preference.includes(option.value);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() =>
                            toggleArrayValue("comfort_preference", option.value)
                          }
                          aria-pressed={active}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                            active
                              ? "border-[#102921] bg-[#102921] text-white"
                              : "border-[#d6dad0] bg-white text-[#2d3e37] hover:border-[#102921]"
                          }`}
                        >
                          {active ? "✓ " : ""}
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Languages */}
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#2d3e37]">
                    Languages
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGE_OPTIONS.map((lang) => {
                      const active = form.languages.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => toggleArrayValue("languages", lang)}
                          aria-pressed={active}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                            active
                              ? "border-[#102921] bg-[#e6eedb] text-[#102921]"
                              : "border-[#d6dad0] bg-white text-[#2d3e37] hover:border-[#102921]"
                          }`}
                        >
                          {active ? "✓ " : ""}
                          {lang}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={form.extra_languages}
                    onChange={(e) => updateField("extra_languages", e.target.value)}
                    placeholder="Add more languages (comma-separated, e.g. Marathi, Gujarati)"
                    className="mt-2.5 w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2 text-xs text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921] sm:text-sm"
                  />
                </div>

                {/* Vehicle types */}
                <div>
                  <p className="mb-2 text-xs font-semibold text-[#2d3e37]">
                    Vehicle types <span className="text-rose-600">*</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {VEHICLE_OPTIONS.map((vehicle) => {
                      const active = form.vehicle_types.includes(vehicle);
                      return (
                        <button
                          key={vehicle}
                          type="button"
                          onClick={() => toggleArrayValue("vehicle_types", vehicle)}
                          aria-pressed={active}
                          className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                            active
                              ? "border-[#102921] bg-[#102921] text-white"
                              : "border-[#d6dad0] bg-white text-[#2d3e37] hover:border-[#102921]"
                          }`}
                        >
                          {active ? "✓ " : ""}
                          {vehicle}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* OC — Profile description field removed from create form; delete this comment block after review manually
                <div>
                  <label
                    htmlFor="driver-description"
                    className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                  >
                    Profile description
                  </label>
                  <textarea
                    id="driver-description"
                    rows={4}
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Mention teaching style, highway/parking practice, patience with beginners, etc."
                    className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Used by the backend to generate your profile embedding for AI recommendations.
                  </p>
                </div>
                */}

                {/* Active status */}
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#f4f3ec] px-4 py-3 text-xs font-medium text-[#102921] sm:text-sm">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => updateField("is_active", e.target.checked)}
                    className="h-4 w-4 rounded accent-[#102921]"
                  />
                  <span>Active profile (visible in the instructor directory)</span>
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceee6] pt-6">
              <p className="text-[11px] text-slate-500">
                API endpoint: <code className="rounded bg-[#f4f3ec] px-1.5 py-0.5">{API_BASE}/drivers</code>
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/"
                  className="rounded-xl border border-[#d6dad0] bg-white px-4 py-2.5 text-xs font-semibold text-[#102921] transition hover:border-[#102921] sm:text-sm"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#102921] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#193d31] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  {submitting ? "Creating driver ID..." : "Create Driver ID"}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
