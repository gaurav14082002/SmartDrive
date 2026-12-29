"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import Navbar from "@/components/Navbar";
import { API_BASE } from "@/lib/drivers";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    phone_number: "",
    email: "",
    location: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone_number: form.phone_number.trim(),
        password: form.password,
        location: form.location.trim(),
        ...(form.email.trim() ? { email: form.email.trim() } : {}),
      };

      await axios.post(`${API_BASE}/users`, payload, {
        withCredentials: true,
      });

      router.push("/");
      router.refresh();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Could not create account. Please check your details."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f6ef] text-[#102921]">
      <Navbar />

      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12 sm:px-6">
        <div className="w-full rounded-2xl border border-[#e4e6dc] bg-white p-6 shadow-xs sm:p-8">
          <span className="inline-block rounded-full bg-[#e6eedb] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#17362b]">
            Learner account
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#102921]">
            Create your account
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Any guest chats from this browser will be saved to your account automatically.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="signup-name"
                className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
              >
                Full name *
              </label>
              <input
                id="signup-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
              />
            </div>

            <div>
              <label
                htmlFor="signup-phone"
                className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
              >
                Phone number *
              </label>
              <input
                id="signup-phone"
                type="tel"
                required
                value={form.phone_number}
                onChange={(e) => updateField("phone_number", e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="signup-email"
                  className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                >
                  Email (optional)
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-location"
                  className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
                >
                  City (optional)
                </label>
                <input
                  id="signup-location"
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="e.g. Faridabad"
                  className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
              >
                Password *
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#102921] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193d31] disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Sign up"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#102921] underline"
            >
              Login
            </Link>
          </p>

          <div className="mt-5 border-t border-[#eceee6] pt-4 text-center">
            <p className="text-xs text-slate-500">
              Are you a driving instructor?{" "}
              <Link
                href="/drivers/create"
                className="font-semibold text-[#102921] hover:underline"
              >
                Join as Instructor →
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
