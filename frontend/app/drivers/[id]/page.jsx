"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import axios from "axios";
import {
  API_BASE,
  formatComfortLabel,
  formatTransmissionLabel,
} from "@/lib/drivers";

function DriverProfileContent() {
  const params = useParams();
  const driverId = params?.id;

  const [driver, setDriver] = useState(null);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function checkRole() {
      try {
        const { data } = await axios.get(`${API_BASE}/users/me`, {
          withCredentials: true,
        });
        if (active) setCanEdit(data?.role === "admin");
      } catch {
        if (active) setCanEdit(false);
      }
    }
    checkRole();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!driverId) return;
    let mounted = true;
    async function loadDriver() {
      setLoading(true);
      setError("");
      try {
        const { data } = await axios.get(`${API_BASE}/drivers/${driverId}`);
        if (mounted) setDriver(data);
      } catch (err) {
        const status = err.response?.status;
        const message =
          status === 404
            ? "Instructor not found."
            : status
              ? `Could not load instructor (${status})`
              : err.message || "Failed to load profile.";
        if (mounted) setError(message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadDriver();
    return () => {
      mounted = false;
    };
  }, [driverId]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102921] hover:underline"
        >
          ← Back to all instructors
        </Link>

        {loading && (
          <div className="mt-6 h-80 animate-pulse rounded-2xl border border-[#e4e6dc] bg-white p-6" />
        )}

        {!loading && error && (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
            <p className="font-semibold">{error}</p>
            <Link
              href="/"
              className="mt-3 inline-block text-xs font-semibold underline"
            >
              Return to instructor directory
            </Link>
          </div>
        )}

        {!loading && !error && driver && (
          <div className="mt-6 space-y-6">
            {/* Profile Summary Card */}
            <section className="rounded-2xl border border-[#e4e6dc] bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-[#102921] sm:text-3xl">
                    {driver.name}
                  </h1>
                  {/* OC — old order was area then location; replaced with highlighted location first then area; delete these lines after review manually
                  <p className="mt-1 text-sm text-slate-600">
                    {driver.area ? `${driver.area}, ` : ""}
                    {driver.location}
                  </p>
                  */}
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600"> {/* OC — location first, highlighted, then area */}
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#e6eedb] px-2.5 py-1 text-xs font-semibold text-[#17362b]"> {/* OC — highlighted location */}
                      {driver.location || "Location not set"} {/* OC */}
                    </span> {/* OC */}
                    {driver.area && <span>{driver.area}</span>} {/* OC — area right after location */}
                  </p> {/* OC */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-md bg-[#e6eedb] px-2.5 py-1 text-xs font-medium text-[#17362b]">
                      {driver.experience_years || 0} yrs experience
                    </span>
                    <span className="rounded-md bg-[#e6eedb] px-2.5 py-1 text-xs font-medium text-[#17362b]">
                      {formatTransmissionLabel(driver.vehicle_types)}
                    </span>
                    <span className="rounded-md bg-[#f4f3ec] px-2.5 py-1 text-xs font-medium text-[#2d3e37]">
                      {formatComfortLabel(driver.comfort_preference)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <div className="rounded-xl bg-[#f4f3ec] px-4 py-3 text-left sm:text-right">
                    <p className="text-lg font-bold text-[#102921]">
                      <span className="text-amber-500">★</span>{" "}
                      {Number(driver.rating || 0).toFixed(1)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {driver.reviews_count || 0} learner reviews
                    </p>
                  </div>
                  {canEdit && (
                    <Link
                      href={`/drivers/${driverId}/edit`}
                      className="rounded-lg border border-[#d6dad0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#102921] transition hover:border-[#102921] hover:bg-[#102921] hover:text-white"
                    >
                      Edit profile
                    </Link>
                  )}
                </div>
              </div>

              {/* OC — profile description/summary removed from profile page; delete these lines after review manually
              <p className="mt-6 text-sm leading-6 text-[#2d3e37]">
                {driver.description || "Experienced local car driving instructor."}
              </p>
              */}

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[#f4f3ec] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Base package
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#102921]">
                    {driver.base_package || "Custom package"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#f4f3ec] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Languages
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#102921]">
                    {(driver.languages || []).join(", ") || "Hindi"}
                  </p>
                </div>
                <div className="rounded-xl bg-[#f4f3ec] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Vehicles
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#102921]">
                    {(driver.vehicle_types || []).join(", ") || "Car"}
                  </p>
                </div>
              </div>

              {driver.price_list && Object.keys(driver.price_list).length > 0 && (
                <div className="mt-6">
                  <h2 className="text-sm font-bold text-[#102921]">Price list</h2>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {Object.entries(driver.price_list).map(([pkg, price]) => (
                      <div
                        key={pkg}
                        className="flex items-center justify-between rounded-xl border border-[#e4e6dc] px-4 py-2.5 text-sm"
                      >
                        <span className="text-slate-700">{pkg}</span>
                        <span className="font-bold text-[#102921]">₹{price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl bg-[#e6eedb] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-[#102921]">
                    Contact &amp; slot booking
                  </p>
                  <p className="text-xs text-[#3b5248]">
                    {driver.phone_number
                      ? `Phone: ${driver.phone_number}`
                      : "Online slot booking & UserPay QR checkout coming next."}
                  </p>
                </div>
                <span className="rounded-lg bg-[#102921] px-4 py-2 text-xs font-semibold text-white">
                  Slot booking coming in Phase 1
                </span>
              </div>
            </section>

            {/* All Reviews */}
            <section className="rounded-2xl border border-[#e4e6dc] bg-white p-6 shadow-xs sm:p-8">
              <h2 className="text-lg font-bold text-[#102921]">
                Learner reviews
              </h2>
              <div className="mt-4 space-y-3">
                {(driver.reviews || []).map((review, idx) => (
                  <div
                    key={`${review.user_name}-${idx}`}
                    className="rounded-xl bg-[#f4f3ec] p-4"
                  >
                    {/* OC — old review header showed only reviewer name + stars; replaced to explicitly show reviewer + full rating; delete these lines after review manually
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-[#102921]">
                        {review.user_name}
                      </p>
                      <span className="text-xs font-semibold text-amber-600">
                        {"★".repeat(review.rating || 0)}
                      </span>
                    </div>
                    */}
                    <div className="flex items-center justify-between gap-3"> {/* OC — reviewer name and rating */}
                      <div> {/* OC */}
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500"> {/* OC */}
                          Reviewed by {/* OC */}
                        </p> {/* OC */}
                        <p className="text-sm font-semibold text-[#102921]"> {/* OC */}
                          {review.user_name} {/* OC */}
                        </p> {/* OC */}
                      </div> {/* OC */}
                      <div className="text-right"> {/* OC */}
                        <span className="text-sm font-semibold text-amber-600"> {/* OC */}
                          {"★".repeat(review.rating || 0)}{"☆".repeat(Math.max(0, 5 - (review.rating || 0)))} {/* OC */}
                        </span> {/* OC */}
                        <p className="text-[11px] text-slate-500"> {/* OC */}
                          {review.rating || 0}/5 {/* OC */}
                        </p> {/* OC */}
                      </div> {/* OC */}
                    </div> {/* OC */}
                    <p className="mt-1.5 text-sm leading-6 text-[#2d3e37]">
                      “{review.comment}”
                    </p>
                    {review.date && (
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        {review.date}
                      </p>
                    )}
                  </div>
                ))}
                {(!driver.reviews || driver.reviews.length === 0) && (
                  <p className="text-sm text-slate-500">No reviews yet.</p>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function DriverProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]">
          <Navbar />
          <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <div className="mt-6 h-80 animate-pulse rounded-2xl border border-[#e4e6dc] bg-white p-6" />
          </main>
        </div>
      }
    >
      <DriverProfileContent />
    </Suspense>
  );
}
