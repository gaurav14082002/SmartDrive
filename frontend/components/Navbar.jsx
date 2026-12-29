"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { API_BASE } from "@/lib/drivers";

export default function Navbar({ onOpenAi }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checkedAuth, setCheckedAuth] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadMe() {
      try {
        const { data } = await axios.get(`${API_BASE}/users/me`, {
          withCredentials: true,
        });
        if (active) setUser(data);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setCheckedAuth(true);
      }
    }

    loadMe();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    try {
      await axios.post(
        `${API_BASE}/users/logout`,
        {},
        { withCredentials: true }
      );
      setUser(null);
      router.push("/");
      router.refresh();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Account";

  return (
    <header className="sticky top-0 z-30 border-b border-[#e4e6dc] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#102921] text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 19L9 5M19 19L15 5M12 7v2M12 12v2M12 17v2" strokeLinecap="round" />
            </svg>
          </span>
          <span className="text-sm font-bold tracking-tight text-[#102921] sm:text-base">
            Car Driving School
          </span>
        </Link>

        <nav className="flex items-center gap-2.5 sm:gap-4">
          <Link
            href="/#find-instructor"
            className="hidden text-xs font-medium text-[#2c4239] transition hover:text-[#102921] md:inline sm:text-sm"
          >
            Find an instructor
          </Link>

          <Link
            href="/drivers/create"
            className="hidden text-xs font-medium text-[#2c4239] transition hover:text-[#102921] sm:inline sm:text-sm"
          >
            Join as Instructor
          </Link>

          {onOpenAi && (
            <button
              type="button"
              onClick={onOpenAi}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e6eedb] px-3 py-2 text-xs font-semibold text-[#102921] transition hover:bg-[#d9e5c9] sm:px-3.5 sm:text-sm"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M10 1.5l1.8 4.7 4.7 1.8-4.7 1.8L10 14.5l-1.8-4.7-4.7-1.8 4.7-1.8L10 1.5zm5.2 10.7l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9.9-2.3z" />
              </svg>
              Ask AI
            </button>
          )}

          {checkedAuth && user ? (
            <div className="flex items-center gap-2">
              <span className="hidden rounded-lg bg-[#f4f3ec] px-3 py-1.5 text-xs font-semibold text-[#102921] sm:inline">
                Hi, {firstName}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-[#d6dad0] bg-white px-3 py-2 text-xs font-semibold text-[#102921] transition hover:border-[#102921] sm:text-sm"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg border border-[#d6dad0] bg-white px-3 py-2 text-xs font-semibold text-[#102921] transition hover:border-[#102921] sm:text-sm"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="rounded-lg bg-[#102921] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#193d31] sm:px-3.5 sm:text-sm"
              >
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
