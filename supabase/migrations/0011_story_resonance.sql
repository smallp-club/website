-- ============================================================
-- 0011_story_resonance.sql
-- Reaktionen + Kommentare unter freigegebenen Erfahrungsberichten.
--
-- Entscheidung Kethe 2026-11-14 (lockert MEMBER_SECURITY.md Linie 2):
--   - Nur eingeloggte Mitglieder sehen und nutzen Reaktionen/Kommentare,
--     und erst 24 h nach Kontoanlage (profiles.created_at).
--   - Drei positive Reaktionen: kenn_ich · danke · regt_an.
--     Eine Reaktion pro Mitglied und Bericht (wechselbar, entfernbar).
--   - Kommentare sind vormoderiert: status 'pending' bis Kethe freigibt.
--
-- Zugriff: ausschließlich über Server-Actions mit Service-Role (gleiches
-- Muster wie stories seit 0008/0010). anon + authenticated bekommen KEINE
-- Rechte — der Anon-Key im Browser kann weder lesen noch schreiben.
-- Die Mitglieds- und 24h-Prüfung liegt damit vollständig auf dem Server.
--
-- Konto-Löschung / Ban (auth.admin.deleteUser) entfernt Reaktionen und
-- Kommentare der Person per ON DELETE CASCADE.
-- Idempotent, mehrfach ausführbar.
-- ============================================================

create table if not exists public.story_reactions (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('kenn_ich', 'danke', 'regt_an')),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create index if not exists story_reactions_story_idx
  on public.story_reactions (story_id);

create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  pseudonym text not null,
  body text not null check (char_length(body) between 2 and 500),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  flags text[] not null default '{}',
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null
);

create index if not exists story_comments_story_status_idx
  on public.story_comments (story_id, status, created_at);
create index if not exists story_comments_status_created_idx
  on public.story_comments (status, created_at desc);

alter table public.story_reactions enable row level security;
alter table public.story_comments enable row level security;

-- Keine Policies für anon/authenticated → RLS verweigert alles.
-- Zusätzlich Grants entziehen (Defense-in-Depth, Lehre aus 0008).
revoke all on public.story_reactions from anon, authenticated;
revoke all on public.story_comments from anon, authenticated;
grant all on public.story_reactions, public.story_comments to service_role;

-- Audit-Log: Kommentar-Freigaben als eigener target_type.
alter table public.admin_audit_log drop constraint if exists admin_audit_log_target_type_check;
alter table public.admin_audit_log add constraint admin_audit_log_target_type_check
  check (target_type in ('story', 'user', 'blocklist', 'mfa', 'comment'));
