alter table public.member_dfs_session
add column if not exists trusted_until timestamptz;

update public.member_dfs_session
set trusted_until = coalesce(trusted_until, timezone('utc', now()) + interval '365 days');

alter table public.member_dfs_session
alter column trusted_until set default timezone('utc', now()) + interval '365 days';

alter table public.member_dfs_session
alter column trusted_until set not null;

create index if not exists idx_member_dfs_session_trusted_until
on public.member_dfs_session(trusted_until);

drop policy if exists shooting_club_no_client_access on public.shooting_club;
create policy shooting_club_no_client_access
on public.shooting_club
for all
to public
using (false)
with check (false);

drop policy if exists member_no_client_access on public.member;
create policy member_no_client_access
on public.member
for all
to public
using (false)
with check (false);

drop policy if exists training_group_no_client_access on public.training_group;
create policy training_group_no_client_access
on public.training_group
for all
to public
using (false)
with check (false);

drop policy if exists lane_no_client_access on public.lane;
create policy lane_no_client_access
on public.lane
for all
to public
using (false)
with check (false);

drop policy if exists volunteer_list_no_client_access on public.volunteer_list;
create policy volunteer_list_no_client_access
on public.volunteer_list
for all
to public
using (false)
with check (false);

drop policy if exists volunteer_task_no_client_access on public.volunteer_task;
create policy volunteer_task_no_client_access
on public.volunteer_task
for all
to public
using (false)
with check (false);

drop policy if exists member_volunteer_task_no_client_access on public.member_volunteer_task;
create policy member_volunteer_task_no_client_access
on public.member_volunteer_task
for all
to public
using (false)
with check (false);

drop policy if exists reservation_no_client_access on public.reservation;
create policy reservation_no_client_access
on public.reservation
for all
to public
using (false)
with check (false);

drop policy if exists fixed_time_no_client_access on public.fixed_time;
create policy fixed_time_no_client_access
on public.fixed_time
for all
to public
using (false)
with check (false);

drop policy if exists fixed_time_lane_no_client_access on public.fixed_time_lane;
create policy fixed_time_lane_no_client_access
on public.fixed_time_lane
for all
to public
using (false)
with check (false);

drop policy if exists member_auth_identity_no_client_access on public.member_auth_identity;
create policy member_auth_identity_no_client_access
on public.member_auth_identity
for all
to public
using (false)
with check (false);

drop policy if exists member_dfs_session_no_client_access on public.member_dfs_session;
create policy member_dfs_session_no_client_access
on public.member_dfs_session
for all
to public
using (false)
with check (false);

create or replace function public.current_member_id()
returns varchar
language sql
stable
security definer
set search_path = public
as $$
  select member_id
  from public.member_auth_identity
  where auth_user_id = auth.uid()
  limit 1;
$$;

create or replace function public.current_shooting_club_id()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select shooting_club_id
  from public.member
  where id = public.current_member_id()
  limit 1;
$$;

create or replace function public.current_member_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select is_admin
    from public.member
    where id = public.current_member_id()
    limit 1
  ), false);
$$;

create or replace function public.list_in_current_club(target_list_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.volunteer_list
    where id = target_list_id
      and shooting_club_id = public.current_shooting_club_id()
  );
$$;

create or replace function public.task_in_current_club(target_task_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.volunteer_task task
    join public.volunteer_list list on list.id = task.volunteer_list_id
    where task.id = target_task_id
      and list.shooting_club_id = public.current_shooting_club_id()
  );
$$;

revoke all on function public.current_member_id() from public;
revoke all on function public.current_shooting_club_id() from public;
revoke all on function public.current_member_is_admin() from public;
revoke all on function public.list_in_current_club(bigint) from public;
revoke all on function public.task_in_current_club(bigint) from public;

grant execute on function public.current_member_id() to authenticated;
grant execute on function public.current_shooting_club_id() to authenticated;
grant execute on function public.current_member_is_admin() to authenticated;
grant execute on function public.list_in_current_club(bigint) to authenticated;
grant execute on function public.task_in_current_club(bigint) to authenticated;

grant select on public.shooting_club to authenticated;
grant select on public.member to authenticated;
grant select, insert, update, delete on public.volunteer_list to authenticated;
grant select, insert, update, delete on public.volunteer_task to authenticated;
grant select, insert, delete on public.member_volunteer_task to authenticated;

grant usage, select on sequence public.dugnadsliste_id_seq to authenticated;
grant usage, select on sequence public.oppgave_id_seq to authenticated;

drop policy if exists shooting_club_no_client_access on public.shooting_club;
drop policy if exists member_no_client_access on public.member;
drop policy if exists volunteer_list_no_client_access on public.volunteer_list;
drop policy if exists volunteer_task_no_client_access on public.volunteer_task;
drop policy if exists member_volunteer_task_no_client_access on public.member_volunteer_task;

create policy shooting_club_select_current_club
on public.shooting_club
for select
to authenticated
using (id = public.current_shooting_club_id());

create policy member_select_own
on public.member
for select
to authenticated
using (id = public.current_member_id());

create policy volunteer_list_select_current_club
on public.volunteer_list
for select
to authenticated
using (shooting_club_id = public.current_shooting_club_id());

create policy volunteer_list_insert_current_club_admin
on public.volunteer_list
for insert
to authenticated
with check (
  public.current_member_is_admin()
  and shooting_club_id = public.current_shooting_club_id()
);

create policy volunteer_list_update_current_club_admin
on public.volunteer_list
for update
to authenticated
using (
  public.current_member_is_admin()
  and shooting_club_id = public.current_shooting_club_id()
)
with check (
  public.current_member_is_admin()
  and shooting_club_id = public.current_shooting_club_id()
);

create policy volunteer_list_delete_current_club_admin
on public.volunteer_list
for delete
to authenticated
using (
  public.current_member_is_admin()
  and shooting_club_id = public.current_shooting_club_id()
);

create policy volunteer_task_select_current_club
on public.volunteer_task
for select
to authenticated
using (public.task_in_current_club(id));

create policy volunteer_task_insert_current_club_admin
on public.volunteer_task
for insert
to authenticated
with check (
  public.current_member_is_admin()
  and public.list_in_current_club(volunteer_list_id)
);

create policy volunteer_task_update_current_club_admin
on public.volunteer_task
for update
to authenticated
using (
  public.current_member_is_admin()
  and public.task_in_current_club(id)
)
with check (
  public.current_member_is_admin()
  and public.list_in_current_club(volunteer_list_id)
);

create policy volunteer_task_delete_current_club_admin
on public.volunteer_task
for delete
to authenticated
using (
  public.current_member_is_admin()
  and public.task_in_current_club(id)
);

create policy member_volunteer_task_select_current_club
on public.member_volunteer_task
for select
to authenticated
using (public.task_in_current_club(volunteer_task_id));

create policy member_volunteer_task_insert_self_current_club
on public.member_volunteer_task
for insert
to authenticated
with check (
  member_id = public.current_member_id()
  and public.task_in_current_club(volunteer_task_id)
);

create policy member_volunteer_task_delete_self_current_club
on public.member_volunteer_task
for delete
to authenticated
using (
  member_id = public.current_member_id()
  and public.task_in_current_club(volunteer_task_id)
);
