# Car Driving School — Implementation Roadmap

This roadmap outlines the architecture, design rules, and phased build plan for **Car Driving School**: a location-based driving instructor discovery and slot-booking platform combining a **manual UI** with a **RAG + LangGraph AI assistant** and **UserPay MCP QR payments**.

---

## Core Architecture & Design Principles

### Keep Both: Manual UI + Chatbot Shortcut
Treat the AI chatbot as a smart shortcut layered on top of the manual flow—**not** as a replacement for it.

**Why not chatbot-only?**
1. **Money & trust:** For payments and a learner's safety/comfort, users want to inspect the driver's profile, reviews, price list, and slots directly before paying.
2. **LLMs can be wrong:** A chatbot can misread a slot or instructor detail; the manual UI acts as the source of truth where the user confirms everything.
3. **User preference:** Many users prefer applying filters and scanning a structured list directly.
4. **Resilience:** If the LLM API goes down or hits rate/cost limits, manual booking continues working normally.

### One Backend, Two Interfaces
Do not build two separate backends. Both the Next.js manual UI and the LangGraph chatbot call the exact same FastAPI business logic and endpoints so slot locking and double-booking prevention live in one place:

```text
Manual UI  ──┐
             ├──> FastAPI (search_drivers, check_slots, create_booking, payment)
Chatbot    ──┘
```

### Website Layout & Connecting Both Flows
- **Homepage (Main Flow):** Location picker, filters (gender/comfort preference, price range, time slot), and the driver listing.
- **Floating Chatbot Panel:** A corner `"Ask AI"` button opening a side panel (not full-screen on load) with a lightweight prompt such as *"Want to learn driving? Tell me what you need and I'll find an instructor."*
- **Rich Chat Responses:** Render interactive driver cards (with a **"View full profile"** button opening the normal driver page), clickable slot buttons, and the payment QR code directly inside the chat.
- **Shared Context:** Manual filters set by the user (location, preferred time) are passed to the chatbot as context.
- **Mandatory Confirmation Screen:** Always display a confirmation screen (driver, date range, time slot, amount) before payment, whether the booking started manually or in chat.

---

## Tech Stack
- **Frontend:** Next.js (App Router, pure JavaScript) + Tailwind CSS (`/frontend`)
- **Backend:** Python + FastAPI + Beanie ODM (`/backend`)
- **Database:** MongoDB
- **AI / Agentic Stack:** LangChain + LangGraph + RAG (embeddings/vector search over driver profiles, reviews, packages & FAQs)
- **Payments:** UserPay MCP Server (dynamic QR code generation & payment status handling)

---

## Build Order & Implementation Phases

> **Golden Rule:** Build and verify the **manual flow first**, then layer the **chatbot** on top using the same tested APIs as tools.

### Phase 0: Project Setup & Core Foundation
- [x] Rename project to **Car Driving School** and remove old VidyaSetu AI metadata/files
- [ ] Configure MongoDB connection (`car_driving_school`), CORS for `/frontend`, and structured backend folders (`routes/`, `services/`, `ai/`)
- [ ] Create seed script with realistic sample driving instructors across multiple nearby locations, price lists, packages, reviews, comfort preferences (`ladies` / `gents`), and open schedule slots

### Phase 1: Manual Discovery, Availability & Booking Flow (Build First)
- [ ] **Driver Data Model & Directory APIs (`search_drivers`):**
  - Store & serve driver name, location/area, reviews & ratings, total years of experience, price list, base/package info, course duration description (e.g., number of days), and comfort preference (`ladies` / `gents`)
  - Filter by selected location, comfort preference, budget/price, and open timing
- [ ] **Slot & Date-Range Availability Engine (`check_slots` & `create_booking`):**
  - Allow users to pick a free daily time window (e.g., `7:00 AM – 8:00 AM`) and date range (or select directly from open timing slots)
  - Enforce atomic slot locking / double-booking prevention in MongoDB so two users cannot book the same driver slot concurrently
- [ ] **Next.js Manual UI:**
  - Homepage with location selector, filter bar, and driver cards
  - Driver profile page showing full reviews, pricing breakdown, course days, and interactive slot picker
  - Pre-payment booking confirmation screen (driver, dates, time slot, total amount)

### Phase 2: Payment Integration via UserPay MCP Server
- [ ] Connect the **UserPay MCP Server** to generate a payment QR code for a pending booking (`payment`)
- [ ] Display the QR code on the confirmation/checkout screen (and later inside chat)
- [ ] Handle payment verification/callback, transition booking status (`pending_payment` -> `confirmed`), and finalize the start date for instructor dispatch

### Phase 3: RAG Pipeline for Driver Discovery & Q&A
- [ ] Index driver profiles, reviews, package descriptions, teaching styles, and driving school FAQs into a vector store with metadata tags (`location`, `comfort_preference`, `price`, `experience_years`)
- [ ] Build a LangChain retrieval pipeline combining **metadata filtering** (location, gender comfort, budget) + **semantic search** (e.g., *"patient instructor for nervous beginner"*, *"best rated near me"*)

### Phase 4: LangGraph Conversational Assistant (Layered on Top)
- [ ] Build a stateful **LangGraph** agent with multi-turn counter-questioning:
  - Detect missing constraints (e.g., location, comfort preference for ladies/gents, preferred morning/evening timings, start date / duration) and ask clear follow-up questions before locking a recommendation
  - Pass active manual UI filters into the graph state as initial context
- [ ] Bind the verified FastAPI endpoints as agent tools (`search_drivers`, `check_slots`, `create_booking`, and UserPay MCP QR generation)
- [ ] Build the Next.js floating `"Ask AI"` side panel supporting:
  - Streaming responses
  - Rich interactive driver cards (with **"View full profile"** link)
  - Clickable time-slot chips
  - Embedded UserPay QR code + mandatory pre-payment confirmation step

### Phase 5: Polish, Testing & Production Readiness
- [ ] End-to-end tests covering double-booking race conditions, slot filtering, RAG retrieval relevance, and LangGraph multi-turn slot-filling
- [ ] Graceful fallback UI when the LLM service is unavailable so manual booking always works
- [ ] Responsive UI polish, loading skeletons, and `README.md` setup instructions
