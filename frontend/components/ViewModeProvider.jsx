"use client"; // OC — client-side view mode (user-only / admin)

import { createContext, useContext, useEffect, useState } from "react"; // OC

const STORAGE_KEY = "car-driving-school-view-mode"; // OC — persist selected mode across refreshes
const ViewModeContext = createContext({ // OC
  mode: "user", // OC — default mode is user-only (view-only) for now
  isUserOnly: true, // OC
  setMode: () => {}, // OC
}); // OC

export function ViewModeProvider({ children }) { // OC
  const [mode, setModeState] = useState("user"); // OC — default user-only since login/signup comes later

  useEffect(() => { // OC
    try { // OC
      const savedMode = window.localStorage.getItem(STORAGE_KEY); // OC
      if (savedMode === "user" || savedMode === "admin") { // OC
        setModeState(savedMode); // OC
      } // OC
    } catch { // OC
      // ignore localStorage errors // OC
    } // OC
  }, []); // OC

  useEffect(() => { // OC — keep mode in sync across tabs
    function handleStorage(event) { // OC
      if (event.key === STORAGE_KEY && (event.newValue === "user" || event.newValue === "admin")) { // OC
        setModeState(event.newValue); // OC
      } // OC
    } // OC
    window.addEventListener("storage", handleStorage); // OC
    return () => window.removeEventListener("storage", handleStorage); // OC
  }, []); // OC

  function setMode(nextMode) { // OC
    if (nextMode !== "user" && nextMode !== "admin") return; // OC
    setModeState(nextMode); // OC
    try { // OC
      window.localStorage.setItem(STORAGE_KEY, nextMode); // OC
    } catch { // OC
      // ignore localStorage errors // OC
    } // OC
  } // OC

  const value = { // OC
    mode, // OC
    isUserOnly: mode === "user", // OC
    setMode, // OC
  }; // OC

  return <ViewModeContext.Provider value={value}>{children}</ViewModeContext.Provider>; // OC
} // OC

export function useViewMode() { // OC
  return useContext(ViewModeContext); // OC
} // OC
