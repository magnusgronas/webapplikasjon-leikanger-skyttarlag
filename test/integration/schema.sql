-- Skytterapp test container schema.
-- Mirrors live Supabase production state. Runs cleanly on a fresh postgres:17-alpine.
-- No DROP statements: this script assumes an empty database.

-- ============================================================================
-- 1. Stub auth + storage schemas (Supabase-managed in production).
-- ============================================================================

create schema if not exists auth;
create schema if not exists storage;

create table if not exists auth.users (
    id uuid primary key default gen_random_uuid()
);

-- Session-scoped current user. Tests set this with: SET LOCAL "request.jwt.claim.sub" = '...';
-- auth.uid() returns the session user, matching Supabase's auth.uid().
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
    select nullif(
        coalesce(
            current_setting('request.jwt.claim.sub', true),
            (current_setting('request.jwt.claims', true)::json ->> 'sub')
        ),
        ''
    )::uuid;
$$;

-- Minimal storage stubs so migrations referencing storage.objects don't break.
-- Tests don't exercise storage; presence is enough.
create table if not exists storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false
);

create table if not exists storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets(id),
    name text,
    owner uuid,
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    metadata jsonb
);

create or replace function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
    select string_to_array(name, '/');
$$;

-- ============================================================================
-- 2. Public schema: shooting clubs and members.
-- ============================================================================

create table public.shooting_club (
    id bigint generated always as identity primary key,
    name varchar not null unique,
    dfs_actor_id bigint
);

create table public.member (
    id varchar primary key,
    shooting_club_id bigint not null references public.shooting_club(id),
    name varchar not null,
    is_admin boolean not null default false,
    klasse varchar,
    member_type varchar,
    dob date,
    address varchar,
    gun_class_code varchar,
    klasse_inne varchar
);

create index idx_member_shooting_club_id on public.member(shooting_club_id);

create table public.member_auth_identity (
    auth_user_id uuid primary key references auth.users(id) on delete cascade,
    email text not null unique,
    member_id varchar references public.member(id),
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now())
);

create index idx_member_auth_identity_member_id on public.member_auth_identity(member_id);

create table public.member_dfs_session (
    auth_user_id uuid not null references auth.users(id) on delete cascade,
    device_id text not null,
    encrypted_cookies text not null,
    expires_at timestamptz,
    updated_at timestamptz not null default timezone('utc', now()),
    trusted_until timestamptz not null default (timezone('utc', now()) + interval '365 days'),
    primary key (auth_user_id, device_id)
);

create index idx_member_dfs_session_expires_at on public.member_dfs_session(expires_at);
create index idx_member_dfs_session_trusted_until on public.member_dfs_session(trusted_until);

-- ============================================================================
-- 3. Volunteer (dugnad) tables.
-- ============================================================================

create table public.volunteer_list (
    id bigint generated always as identity primary key,
    shooting_club_id bigint not null references public.shooting_club(id),
    title varchar not null
);

create index idx_volunteer_list_shooting_club_id on public.volunteer_list(shooting_club_id);

create table public.volunteer_task (
    id bigint generated always as identity primary key,
    volunteer_list_id bigint not null references public.volunteer_list(id),
    title varchar not null,
    description varchar not null,
    deadline date not null,
    workload integer not null check (workload >= 0),
    is_completed boolean not null default false,
    max_participants integer not null check (max_participants > 0),
    estimated_hours integer default 1 check (estimated_hours > 0),
    difficulty integer default 2 check (difficulty >= 1 and difficulty <= 3)
);

create index idx_volunteer_task_volunteer_list_id on public.volunteer_task(volunteer_list_id);

create table public.member_volunteer_task (
    member_id varchar not null references public.member(id),
    volunteer_task_id bigint not null references public.volunteer_task(id),
    completed_at timestamptz,
    primary key (member_id, volunteer_task_id)
);

create index idx_member_volunteer_task_task_id on public.member_volunteer_task(volunteer_task_id);
create index idx_member_volunteer_task_member_completed
    on public.member_volunteer_task(member_id, completed_at desc);

-- ============================================================================
-- 4. Lanes, training groups, reservations (used by other features).
-- ============================================================================

create table public.lanes (
    id bigint generated always as identity primary key,
    name varchar not null,
    description text,
    distance integer not null,
    is_inside boolean not null,
    num_targets integer not null
);

create table public.training_group (
    id bigint generated always as identity primary key,
    shooting_club_id bigint not null references public.shooting_club(id),
    name varchar not null,
    description text,
    unique (shooting_club_id, name)
);

create index idx_training_group_shooting_club_id on public.training_group(shooting_club_id);

create table public.training_group_member (
    training_group_id integer not null references public.training_group(id),
    member_id varchar not null references public.member(id),
    primary key (training_group_id, member_id)
);

create sequence public.training_group_schedule_id_seq;

create table public.training_group_schedule (
    id integer primary key default nextval('public.training_group_schedule_id_seq'),
    training_group_id integer not null references public.training_group(id),
    lane_id integer not null references public.lanes(id),
    day_of_week integer not null check (day_of_week >= 1 and day_of_week <= 7),
    start_time time not null,
    end_time time not null,
    target_start integer not null,
    target_end integer not null
);

alter sequence public.training_group_schedule_id_seq owned by public.training_group_schedule.id;

create table public.fixed_time (
    id bigint generated always as identity primary key,
    training_group_id bigint not null references public.training_group(id),
    weekday integer not null check (weekday >= 1 and weekday <= 7),
    start_time integer not null,
    end_time integer not null,
    unique (training_group_id, weekday, start_time, end_time)
);

create index idx_fixed_time_training_group_id on public.fixed_time(training_group_id);

create table public.fixed_time_lane (
    fixed_time_id bigint not null references public.fixed_time(id),
    lane_id bigint not null references public.lanes(id),
    primary key (fixed_time_id, lane_id)
);

create index idx_fixed_time_lane_lane_id on public.fixed_time_lane(lane_id);

create table public.reservation (
    id bigint generated always as identity primary key,
    member_id varchar references public.member(id),
    training_group_id bigint references public.training_group(id),
    lane_id bigint not null references public.lanes(id),
    is_group_training boolean not null default false,
    reservation_date date not null,
    target_number integer not null default -1,
    start_time time not null,
    end_time time not null,
    is_logged boolean default false,
    unique (lane_id, reservation_date, start_time, target_number)
);

create index idx_reservation_member_id on public.reservation(member_id);
create index idx_reservation_lane_id on public.reservation(lane_id);
create index idx_reservation_training_group_id on public.reservation(training_group_id);

-- ============================================================================
-- 5. Loggbok and documents.
-- ============================================================================

create table public.loggbok (
    id bigint generated always as identity primary key,
    reservation_id bigint references public.reservation(id) unique,
    skytter_id varchar not null references public.member(id),
    dato date not null,
    lane_id integer not null,
    log text
);

create table public.loggbok_image (
    id bigint generated always as identity primary key,
    loggbok_id bigint references public.loggbok(id),
    image_url text not null,
    created_at timestamptz default now()
);

create table public.document (
    id bigint generated always as identity primary key,
    shooting_club_id bigint not null references public.shooting_club(id),
    name varchar not null,
    category varchar,
    path text not null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now()),
    unique (shooting_club_id, name)
);

-- ============================================================================
-- 6. Helper functions used by RLS policies + RPCs.
-- ============================================================================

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
    select coalesce(
        (select is_admin from public.member where id = public.current_member_id() limit 1),
        false
    );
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

create or replace function public.set_dugnad_task_completion(
    target_task_id bigint,
    target_completed boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.uid() is null then
        raise exception 'not_authenticated';
    end if;

    if not public.current_member_is_admin() then
        raise exception 'admin_required';
    end if;

    if not public.task_in_current_club(target_task_id) then
        raise exception 'task_not_found';
    end if;

    update public.volunteer_task
    set is_completed = target_completed
    where id = target_task_id;

    update public.member_volunteer_task
    set completed_at = case
        when target_completed then coalesce(completed_at, timezone('utc', now()))
        else null
    end
    where volunteer_task_id = target_task_id;
end;
$$;

create or replace function public.toggle_dugnad_task_registration(
    target_task_id bigint
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
    acting_member_id varchar;
    task_row public.volunteer_task;
    existing_count int;
    current_registrations int;
begin
    if auth.uid() is null then
        raise exception 'not_authenticated';
    end if;

    acting_member_id := public.current_member_id();
    if acting_member_id is null then
        raise exception 'not_authenticated';
    end if;

    if not public.task_in_current_club(target_task_id) then
        return 'task_not_found';
    end if;

    select * into task_row
    from public.volunteer_task
    where id = target_task_id
    for update;

    if not found then
        return 'task_not_found';
    end if;

    select count(*) into existing_count
    from public.member_volunteer_task
    where member_id = acting_member_id
      and volunteer_task_id = target_task_id;

    if existing_count > 0 then
        delete from public.member_volunteer_task
        where member_id = acting_member_id
          and volunteer_task_id = target_task_id;
        return 'removed';
    end if;

    if task_row.is_completed then
        return 'task_completed';
    end if;

    select count(*) into current_registrations
    from public.member_volunteer_task
    where volunteer_task_id = target_task_id;

    if current_registrations >= task_row.max_participants then
        return 'task_full';
    end if;

    insert into public.member_volunteer_task (member_id, volunteer_task_id)
    values (acting_member_id, target_task_id);

    return 'added';
end;
$$;

-- ============================================================================
-- 7. Roles used by PostgREST (matches Supabase production).
-- ============================================================================

do $$
begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then
        create role anon nologin noinherit;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then
        create role authenticated nologin noinherit;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then
        create role service_role nologin noinherit bypassrls;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticator') then
        create role authenticator noinherit login password 'authenticator';
    end if;
end$$;

grant anon, authenticated, service_role to authenticator;
grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth to anon, authenticated, service_role;
grant select on auth.users to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;
grant all on all functions in schema public to authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- ============================================================================
-- 8. Enable RLS + policies (mirrors production).
-- ============================================================================

alter table public.shooting_club enable row level security;
alter table public.member enable row level security;
alter table public.member_auth_identity enable row level security;
alter table public.member_dfs_session enable row level security;
alter table public.volunteer_list enable row level security;
alter table public.volunteer_task enable row level security;
alter table public.member_volunteer_task enable row level security;
alter table public.lanes enable row level security;
alter table public.training_group enable row level security;
alter table public.training_group_member enable row level security;
alter table public.training_group_schedule enable row level security;
alter table public.fixed_time enable row level security;
alter table public.fixed_time_lane enable row level security;
alter table public.reservation enable row level security;
alter table public.loggbok enable row level security;
alter table public.loggbok_image enable row level security;
alter table public.document enable row level security;

create policy shooting_club_select_current_club on public.shooting_club
    for select to authenticated
    using (id = public.current_shooting_club_id());

create policy member_select_own on public.member
    for select to authenticated
    using (id::text = public.current_member_id()::text);

create policy member_auth_identity_no_client_access on public.member_auth_identity
    for all to public using (false) with check (false);

create policy member_dfs_session_no_client_access on public.member_dfs_session
    for all to public using (false) with check (false);

create policy volunteer_list_select_current_club on public.volunteer_list
    for select to authenticated
    using (shooting_club_id = public.current_shooting_club_id());

create policy volunteer_list_insert_current_club_admin on public.volunteer_list
    for insert to authenticated
    with check (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id());

create policy volunteer_list_update_current_club_admin on public.volunteer_list
    for update to authenticated
    using (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id())
    with check (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id());

create policy volunteer_list_delete_current_club_admin on public.volunteer_list
    for delete to authenticated
    using (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id());

create policy volunteer_task_select_current_club on public.volunteer_task
    for select to authenticated
    using (public.task_in_current_club(id));

create policy volunteer_task_insert_current_club_admin on public.volunteer_task
    for insert to authenticated
    with check (public.current_member_is_admin() and public.list_in_current_club(volunteer_list_id));

create policy volunteer_task_update_current_club_admin on public.volunteer_task
    for update to authenticated
    using (public.current_member_is_admin() and public.task_in_current_club(id))
    with check (public.current_member_is_admin() and public.list_in_current_club(volunteer_list_id));

create policy volunteer_task_delete_current_club_admin on public.volunteer_task
    for delete to authenticated
    using (public.current_member_is_admin() and public.task_in_current_club(id));

create policy member_volunteer_task_select_current_club on public.member_volunteer_task
    for select to authenticated
    using (public.task_in_current_club(volunteer_task_id));

create policy member_volunteer_task_insert_self_current_club on public.member_volunteer_task
    for insert to authenticated
    with check (member_id::text = public.current_member_id()::text and public.task_in_current_club(volunteer_task_id));

create policy member_volunteer_task_delete_self_current_club on public.member_volunteer_task
    for delete to authenticated
    using (member_id::text = public.current_member_id()::text and public.task_in_current_club(volunteer_task_id));

create policy document_select_current_club on public.document
    for select to authenticated
    using (shooting_club_id = public.current_shooting_club_id());

create policy document_insert_admin_current_club on public.document
    for insert to authenticated
    with check (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id());

create policy document_update_admin_current_club on public.document
    for update to authenticated
    using (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id())
    with check (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id());

create policy document_delete_admin_current_club on public.document
    for delete to authenticated
    using (public.current_member_is_admin() and shooting_club_id = public.current_shooting_club_id());

-- Lock everything else down by default.
create policy lanes_no_client_access on public.lanes for all to public using (false) with check (false);
create policy training_group_no_client_access on public.training_group for all to public using (false) with check (false);
create policy training_group_member_no_client_access on public.training_group_member for all to public using (false) with check (false);
create policy training_group_schedule_no_client_access on public.training_group_schedule for all to public using (false) with check (false);
create policy fixed_time_no_client_access on public.fixed_time for all to public using (false) with check (false);
create policy fixed_time_lane_no_client_access on public.fixed_time_lane for all to public using (false) with check (false);
create policy reservation_no_client_access on public.reservation for all to public using (false) with check (false);
create policy loggbok_no_client_access on public.loggbok for all to public using (false) with check (false);
create policy loggbok_image_no_client_access on public.loggbok_image for all to public using (false) with check (false);
