create table if not exists public.planner135 (
 id uuid primary key references auth.users(id) on delete cascade,
 doc jsonb not null
);
alter table public.planner135 enable row level security;
revoke all on public.planner135 from anon;
grant select,insert,update,delete on public.planner135 to authenticated;
drop policy if exists own_plan on public.planner135;
create policy own_plan on public.planner135 for all to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

