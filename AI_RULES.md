# AI Development Guidelines & Rules — Ajuda Eletricista Pro

This document defines the core tech stack architecture and strict library usage rules for AI agents and developers working on this codebase.

---

## Tech Stack Overview

- **Framework & SSR**: TanStack Start (`@tanstack/react-start`) built on Vite and Nitro for full-stack React server-side rendering and server functions.
- **Routing**: TanStack Router (`@tanstack/react-router`) using file-based routing in `src/routes/`.
- **Language**: TypeScript 5+ configured with strict type-checking.
- **UI Engine**: React 19 (`react`, `react-dom`).
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`) with OKLCH CSS variables design system defined in `src/styles.css`.
- **UI Components & Icons**: Shadcn UI built on top of Radix UI primitives (`@radix-ui/react-*`), styled with Tailwind CSS, and icon set powered by `lucide-react`.
- **Database & Authentication**: Supabase (`@supabase/supabase-js`) providing Postgres DB, Row-Level Security (RLS), and Authentication, with integrated TanStack Start auth middlewares.
- **Data Fetching & State**: TanStack Query (`@tanstack/react-query`) for server state management, caching, and mutation invalidation.
- **Form Handling & Validation**: `react-hook-form` integrated with `zod` and `@hookform/resolvers`.
- **Notifications**: Sonner (`sonner`) for toast notifications.

---

## Library Usage Rules & Conventions

### 1. File Structure & Routing (`@tanstack/react-router`)
- **File-based Routing**: All application routes live inside `src/routes/`.
  - Nested routes inside `src/routes/_authenticated/` require user authentication.
  - Dynamic routes use the `$id` naming convention (e.g., `projects.$id.tsx`).
- **Never create**: `src/pages/`, `app/layout.tsx`, or Next.js/Remix style layout structures. The root shell lives exclusively in `src/routes/__root.tsx`.
- **Navigation**: Use `Link` from `@tanstack/react-router` for declarative navigation and `useNavigate` for imperative redirects.

### 2. Data Fetching & Mutations (`@tanstack/react-query`)
- Use `useQuery` for fetching data from Supabase.
- Use `useMutation` for writes, updates, and deletes.
- Always invalidate related Query Keys on mutation success via `queryClient.invalidateQueries({ queryKey: [...] })`.

### 3. Database & Auth (`@supabase/supabase-js`)
- **Client Side**: Import `supabase` from `@/integrations/supabase/client`.
- **Server Side Admin Operations**: Import `supabaseAdmin` from `@/integrations/supabase/client.server` (bypasses RLS for trusted server functions).
- Do not bypass RLS policies unless specifically writing administrative server functions.

### 4. Forms & Schema Validation (`react-hook-form` + `zod`)
- Use `zod` for input validation schemas.
- Bind forms using `react-hook-form` and `@hookform/resolvers/zod`.
- For simple quick dialog forms, standard React controlled state or standard HTML form submit handlers paired with TanStack Query mutations are acceptable.

### 5. UI Components & Styling (`Tailwind CSS` + `shadcn/ui`)
- Always utilize pre-built components from `@/components/ui/` (e.g., `Button`, `Card`, `Dialog`, `Input`, `Select`).
- Do not edit raw Radix UI packages directly—use the wrapped UI components in `src/components/ui/`.
- Use `lucide-react` for all icons.
- Use `cn()` from `@/lib/utils` for conditional class merging.

### 6. Notifications (`sonner`)
- Use `toast.success("Message")`, `toast.error("Error message")`, or `toast.info("Info")` from `sonner` for user feedback on async operations.

### 7. Formats & Helpers (`src/lib/`)
- Use `brl()` from `@/lib/format` for formatting Brazilian Real currency (`R$ 1.234,56`).
- Use `dateBR()` for Brazilian date formatting (`DD/MM/YYYY`).
- Use `POINT_TYPES`, `PROPERTY_TYPES`, and `STATUS_LABELS` constants from `@/lib/format` for domain-specific labels.