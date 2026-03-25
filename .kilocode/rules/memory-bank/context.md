# Active Context: SmartTimetable

## Current State

**Project Status**: ✅ Core feature complete — Prisma schema, scheduling algorithm, and dashboard UI implemented

The template is a clean Next.js 16 starter with TypeScript and Tailwind CSS 4. It's ready for AI-assisted expansion to build any type of application.

## Recently Completed

- [x] Base Next.js 16 setup with App Router
- [x] TypeScript configuration with strict mode
- [x] Tailwind CSS 4 integration
- [x] ESLint configuration
- [x] Memory bank documentation
- [x] Recipe system for common features
- [x] Prisma v7 schema with Teacher, Classroom, Subject, StudentGroup, Lesson, AvailabilitySlot
- [x] DB-level unique constraints preventing double-booking
- [x] Greedy gap-minimising scheduling algorithm with validateSchedule
- [x] REST API: GET /api/schedule (seed) + POST /api/schedule (run algorithm)
- [x] Weekly timetable grid UI (drag-and-drop, colour-coded subjects)
- [x] Dark mode toggle (class-based, persisted to localStorage)
- [x] Stats bar + subject legend + group filter pills

## Current Structure

| File/Directory | Purpose | Status |
|----------------|---------|--------|
| `prisma/schema.prisma` | All 6 entity models + DayOfWeek enum | ✅ Done |
| `prisma/migrations/` | SQLite migration | ✅ Applied |
| `src/lib/scheduler.ts` | Scheduling algorithm + validators | ✅ Done |
| `src/lib/prisma.ts` | Prisma singleton with libsql adapter | ✅ Done |
| `src/app/api/schedule/route.ts` | GET (seed) + POST (generate) | ✅ Done |
| `src/app/timetable/page.tsx` | Main dashboard page (client) | ✅ Done |
| `src/components/TimetableGrid.tsx` | Weekly grid with drag-and-drop | ✅ Done |
| `src/components/StatsBar.tsx` | Stats cards + violations panel | ✅ Done |
| `src/components/ThemeToggle.tsx` | Dark/light mode toggle | ✅ Done |
| `src/app/page.tsx` | Redirects to /timetable | ✅ Done |

## Current Focus

The template is ready. Next steps depend on user requirements:

1. What type of application to build
2. What features are needed
3. Design/branding preferences

## Quick Start Guide

### To add a new page:

Create a file at `src/app/[route]/page.tsx`:
```tsx
export default function NewPage() {
  return <div>New page content</div>;
}
```

### To add components:

Create `src/components/` directory and add components:
```tsx
// src/components/ui/Button.tsx
export function Button({ children }: { children: React.ReactNode }) {
  return <button className="px-4 py-2 bg-blue-600 text-white rounded">{children}</button>;
}
```

### To add a database:

Follow `.kilocode/recipes/add-database.md`

### To add API routes:

Create `src/app/api/[route]/route.ts`:
```tsx
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Hello" });
}
```

## Available Recipes

| Recipe | File | Use Case |
|--------|------|----------|
| Add Database | `.kilocode/recipes/add-database.md` | Data persistence with Drizzle + SQLite |

## Pending Improvements

- [ ] Add more recipes (auth, email, etc.)
- [ ] Add example components
- [ ] Add testing setup recipe

## Session History

| Date | Changes |
|------|---------|
| Initial | Template created with base setup |
| 2026-03-25 | SmartTimetable: Prisma schema, scheduling algorithm, timetable dashboard UI |
