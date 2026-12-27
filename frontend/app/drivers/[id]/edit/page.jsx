"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useViewMode } from "@/components/ViewModeProvider"; // OC — block edit form in user-only view
import { API_BASE } from "@/lib/drivers";

const CITY_SUGGESTIONS = ["Faridabad", "Gurgaon", "Jaipur", "Delhi", "Noida"];
const COMFORT_OPTIONS = [
  { value: "ladies", label: "Ladies" },
  { value: "gents", label: "Gents" },
];
const LANGUAGE_OPTIONS = ["Hindi", "English", "Punjabi", "Haryanvi"];
const VEHICLE_OPTIONS = ["Manual", "Automatic"];
const PACKAGE_DISTANCES = ["7 km", "10 km", "15 km"];

function parseBasePackage(text = "") {
  const prices = { "7 km": "", "10 km": "", "15 km": "" };
  for (const dist of PACKAGE_DISTANCES) {
    const match = text.match(new RegExp(`${dist}\\s*-\\s*₹?\\s*([0-9,]+)`, "i"));
    if (match) prices[dist] = match[1].replace(/,/g, "");
  }
  return prices;
}

function formatBasePackage(prices = {}) {
  const parts = [];
  for (const dist of PACKAGE_DISTANCES) {
    const raw = (prices[dist] || "").trim();
    if (!raw) continue;
    const amount = Number(raw);
    if (!Number.isNaN(amount) && amount >= 0) {
      parts.push(`${dist} - ₹${amount.toLocaleString("en-IN")}`);
    }
  }
  return parts.join(" | ");
}

function EditDriverContent() {
  const params = useParams();
  const router = useRouter();
  const driverId = params?.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: "",
    location: "",
    area: "",
    phone_number: "",
    experience_years: "0",
    package_prices: { "7 km": "", "10 km": "", "15 km": "" },
    // description: "",  // OC — profile description field removed from edit form; delete this line after review manually
    comfort_preference: ["ladies", "gents"],
    languages: ["Hindi"],
    extra_languages: "",
    vehicle_types: ["Manual"],
    is_active: true,
  });

  useEffect(() => {
    if (!driverId) return;
    let mounted = true;

    async function loadDriver() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_BASE}/drivers/${driverId}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(
            res.status === 404
              ? "Instructor not found."
              : `Could not load instructor (${res.status})`
          );
        }
        const d = await res.json();
        if (!mounted) return;

        const savedLangs = Array.isArray(d.languages) ? d.languages : ["Hindi"];
        const standardLangs = savedLangs.filter((l) =>
          LANGUAGE_OPTIONS.includes(l)
        );
        const extraLangs = savedLangs.filter(
          (l) => !LANGUAGE_OPTIONS.includes(l)
        );

        const savedVehicles = Array.isArray(d.vehicle_types)
          ? d.vehicle_types.filter((v) => VEHICLE_OPTIONS.includes(v))
          : [];

        setForm({
          name: d.name || "",
          location: d.location || "",
          area: d.area || "",
          phone_number: d.phone_number || "",
          experience_years: String(d.experience_years ?? 0),
          package_prices: parseBasePackage(d.base_package || ""),
          // description: d.description || "",  // OC — profile description field removed from edit form; delete this line after review manually
          comfort_preference: Array.isArray(d.comfort_preference)
            ? d.comfort_preference
            : ["ladies", "gents"],
          languages: standardLangs,
          extra_languages: extraLangs.join(", "),
          vehicle_types: savedVehicles.length > 0 ? savedVehicles : ["Manual"],
          is_active: d.is_active !== false,
        });
      } catch (err) {
        if (mounted) setError(err.message || "Failed to load profile.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadDriver();
    return () => {
      mounted = false;
    };
  }, [driverId]);

  function toggleValue(field, value) {
    setForm((prev) => {
      const list = prev[field];
      return {
        ...prev,
        [field]: list.includes(value)
          ? list.filter((item) => item !== value)
          : [...list, value],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaved(false);

    if (!form.name.trim() || !form.location.trim()) {
      setError("Name and city are required.");
      return;
    }
    if (form.vehicle_types.length === 0) {
      setError("Select at least one vehicle type (Manual or Automatic).");
      return;
    }

    const exp = Number.parseInt(form.experience_years || "0", 10);
    if (Number.isNaN(exp) || exp < 0) {
      setError("Experience years must be 0 or greater.");
      return;
    }

    const extras = form.extra_languages
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const languages = Array.from(new Set([...form.languages, ...extras]));

    const payload = {
      name: form.name.trim(),
      location: form.location.trim(),
      area: form.area.trim(),
      phone_number: form.phone_number.trim(),
      experience_years: exp,
      base_package: formatBasePackage(form.package_prices),
      // description: form.description.trim(),  // OC — profile description field removed from edit payload; delete this line after review manually
      comfort_preference: form.comfort_preference,
      languages: languages.length > 0 ? languages : ["Hindi"],
      vehicle_types: form.vehicle_types,
      is_active: form.is_active,
    };

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/drivers/${driverId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : `Failed to update driver (${res.status})`
        );
      }

      setSaved(true);
      router.push(`/drivers/${driverId}`);
    } catch (err) {
      setError(err.message || "Could not update driver profile.");
    } finally {
      setSaving(false);
    }
  }

  const packagePreview = formatBasePackage(form.package_prices);

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href={`/drivers/${driverId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102921] hover:underline"
        >
          ← Back to driver profile
        </Link>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#102921]">
          Edit driver profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Updates via <code className="rounded bg-[#e6eedb] px-1.5 py-0.5 text-xs">PATCH /drivers/{driverId}</code>.
          Embeddings automatically refresh only if searchable details change.
        </p>

        {loading && (
          <div className="mt-6 h-80 animate-pulse rounded-2xl border border-[#e4e6dc] bg-white p-6" />
        )}

        {!loading && (
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-5 rounded-2xl border border-[#e4e6dc] bg-white p-6 shadow-xs sm:p-8"
          >
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            )}
            {saved && (
              <div className="rounded-xl border border-[#cddab8] bg-[#e6eedb] px-4 py-3 text-sm text-[#102921]">
                Profile updated successfully!
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2d3e37]">
                  Full name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[#d6dad0] px-3.5 py-2.5 text-sm outline-none focus:border-[#102921]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2d3e37]">
                  City / Location *
                </label>
                <input
                  type="text"
                  list="edit-city-suggestions"
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full rounded-xl border border-[#d6dad0] px-3.5 py-2.5 text-sm outline-none focus:border-[#102921]"
                />
                <datalist id="edit-city-suggestions">
                  {CITY_SUGGESTIONS.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2d3e37]">
                  Area / Locality
                </label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className="w-full rounded-xl border border-[#d6dad0] px-3.5 py-2.5 text-sm outline-none focus:border-[#102921]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2d3e37]">
                  Phone number
                </label>
                <input
                  type="tel"
                  value={form.phone_number}
                  onChange={(e) =>
                    setForm({ ...form, phone_number: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#d6dad0] px-3.5 py-2.5 text-sm outline-none focus:border-[#102921]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#2d3e37]">
                  Experience (years)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.experience_years}
                  onChange={(e) =>
                    setForm({ ...form, experience_years: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#d6dad0] px-3.5 py-2.5 text-sm outline-none focus:border-[#102921]"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#2d3e37]">
                Base package (7 km / 10 km / 15 km)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {PACKAGE_DISTANCES.map((dist) => (
                  <div
                    key={dist}
                    className="rounded-xl border border-[#d6dad0] bg-[#fafaf6] p-3"
                  >
                    <label className="mb-1.5 block text-xs font-bold text-[#102921]">
                      {dist}
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-semibold text-slate-500">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.package_prices[dist]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            package_prices: {
                              ...form.package_prices,
                              [dist]: e.target.value,
                            },
                          })
                        }
                        placeholder="Amount"
                        className="w-full rounded-lg border border-[#d6dad0] bg-white py-2 pr-3 pl-7 text-sm outline-none focus:border-[#102921]"
                      />
                    </div>
                  </div>
                ))}
              </div>
              {packagePreview && (
                <p className="mt-2 text-[11px] text-[#3b5248]">
                  Will be saved as:{" "}
                  <span className="font-semibold text-[#102921]">
                    {packagePreview}
                  </span>
                </p>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#2d3e37]">
                Comfort preference
              </p>
              <div className="flex flex-wrap gap-2">
                {COMFORT_OPTIONS.map((opt) => {
                  const active = form.comfort_preference.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleValue("comfort_preference", opt.value)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                        active
                          ? "border-[#102921] bg-[#102921] text-white"
                          : "border-[#d6dad0] bg-white text-[#2d3e37]"
                      }`}
                    >
                      {active ? "✓ " : ""}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#2d3e37]">
                Vehicle types *
              </p>
              <div className="flex flex-wrap gap-2">
                {VEHICLE_OPTIONS.map((vehicle) => {
                  const active = form.vehicle_types.includes(vehicle);
                  return (
                    <button
                      key={vehicle}
                      type="button"
                      onClick={() => toggleValue("vehicle_types", vehicle)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                        active
                          ? "border-[#102921] bg-[#102921] text-white"
                          : "border-[#d6dad0] bg-white text-[#2d3e37]"
                      }`}
                    >
                      {active ? "✓ " : ""}
                      {vehicle}
                    </button>
                  );
                })}
              </div>
            </div>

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
                      onClick={() => toggleValue("languages", lang)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                        active
                          ? "border-[#102921] bg-[#e6eedb] text-[#102921]"
                          : "border-[#d6dad0] bg-white text-[#2d3e37]"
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
                onChange={(e) =>
                  setForm({ ...form, extra_languages: e.target.value })
                }
                placeholder="More languages (comma-separated)"
                className="mt-2.5 w-full rounded-xl border border-[#d6dad0] px-3.5 py-2 text-sm outline-none focus:border-[#102921]"
              />
            </div>

            {/* OC — Profile description field removed from edit form; delete this comment block after review manually
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#2d3e37]">
                Profile description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full rounded-xl border border-[#d6dad0] px-3.5 py-2.5 text-sm outline-none focus:border-[#102921]"
              />
            </div>
            */}

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-[#f4f3ec] px-4 py-3 text-sm font-medium text-[#102921]">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
                className="h-4 w-4 accent-[#102921]"
              />
              <span>Active profile</span>
            </label>

            <div className="flex items-center justify-end gap-3 border-t border-[#eceee6] pt-5">
              <Link
                href={`/drivers/${driverId}`}
                className="rounded-xl border border-[#d6dad0] bg-white px-4 py-2.5 text-sm font-semibold text-[#102921]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#102921] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#193d31] disabled:opacity-60"
              >
                {saving ? "Saving changes..." : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

export default function EditDriverPage() {
  const { isUserOnly } = useViewMode(); // OC — user-only mode blocks edit profile UI
  if (isUserOnly) { // OC — render read-only notice instead of edit form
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
              Editing profiles is disabled {/* OC */}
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
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]">
          <Navbar />
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <div className="mt-6 h-80 animate-pulse rounded-2xl border border-[#e4e6dc] bg-white p-6" />
          </main>
        </div>
      }
    >
      <EditDriverContent />
    </Suspense>
  );
}
