"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import Navbar from "@/components/Navbar";
import { API_BASE } from "@/lib/drivers";

export default function LoginPage() {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await axios.post(
        `${API_BASE}/users/login`,
        {
          phone_number: phoneNumber.trim(),
          password,
        },
        { withCredentials: true }
      );
      router.push("/");
      router.refresh();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Login failed. Please check your phone number and password."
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
            Welcome back
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Log in to save your chats and manage your driving lessons.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="login-phone"
                className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
              >
                Phone number
              </label>
              <input
                id="login-phone"
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold text-[#2d3e37]"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#d6dad0] bg-white px-3.5 py-2.5 text-sm text-[#102921] outline-none placeholder:text-slate-400 focus:border-[#102921]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#102921] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#193d31] disabled:opacity-60"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            New here?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[#102921] underline"
            >
              Create an account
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
