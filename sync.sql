-- 135 · Run once in Supabase SQL Editor. Keeps older manual backups intact.
begin;
create table if not exists public.planner135_sync (
  owner uuid primary key references auth.users(id) on delete cascade,
  rev bigint not null check (rev >= 1),
  plan jsonb not null check (jsonb_typeof(plan) = 'object')
);
alter table public.planner135_sync enable row level security;
revoke all on public.planner135_sync from public, anon, authenticated;
grant select,insert,update on public.planner135_sync to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'planner135_sync' and policyname = 'private_tasks_135') then
    create policy private_tasks_135 on public.planner135_sync
      for all to authenticated
      using (owner = (select auth.uid()))
      with check (owner = (select auth.uid()));
  end if;
end $$;
commit;
