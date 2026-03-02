create table if not exists public.shooting_club (
  id bigint generated always as identity primary key,
  name varchar not null unique
);

create table if not exists public.member (
  id varchar primary key,
  shooting_club_id bigint not null references public.shooting_club(id) on delete cascade,
  name varchar not null,
  is_admin boolean not null default false,
  klasse varchar,
  member_type varchar,
  dob date,
  address varchar
);

create table if not exists public.training_group (
  id bigint generated always as identity primary key,
  shooting_club_id bigint not null references public.shooting_club(id) on delete cascade,
  name varchar not null,
  unique (shooting_club_id, name)
);

create table if not exists public.lane (
  id bigint generated always as identity primary key,
  shooting_club_id bigint not null references public.shooting_club(id) on delete cascade,
  lane_number integer not null,
  length integer not null,
  constraint lane_number_chk check (lane_number > 0),
  constraint lane_length_chk check (length > 0),
  unique (shooting_club_id, lane_number)
);

create table if not exists public.volunteer_list (
  id bigint generated always as identity primary key,
  shooting_club_id bigint not null references public.shooting_club(id) on delete cascade,
  title varchar not null
);

create table if not exists public.volunteer_task (
  id bigint generated always as identity primary key,
  volunteer_list_id bigint not null references public.volunteer_list(id) on delete cascade,
  title varchar not null,
  description varchar not null,
  deadline date not null,
  workload integer not null,
  is_completed boolean not null default false,
  max_participants integer not null,
  constraint volunteer_task_workload_chk check (workload >= 0),
  constraint volunteer_task_max_participants_chk check (max_participants > 0)
);

create table if not exists public.member_volunteer_task (
  member_id varchar not null references public.member(id) on delete cascade,
  volunteer_task_id bigint not null references public.volunteer_task(id) on delete cascade,
  primary key (member_id, volunteer_task_id)
);

create table if not exists public.reservation (
  id bigint generated always as identity primary key,
  member_id varchar not null references public.member(id) on delete cascade,
  training_group_id bigint references public.training_group(id) on delete set null,
  lane_id bigint not null references public.lane(id) on delete restrict,
  is_group_training boolean not null default false,
  reservation_date date not null,
  start_time integer not null,
  end_time integer not null,
  constraint reservation_time_chk check (start_time >= 0 and end_time > start_time),
  constraint reservation_unique_slot unique (lane_id, reservation_date, start_time, end_time),
  constraint reservation_group_chk check (
    (is_group_training = true and training_group_id is not null) or
    (is_group_training = false)
  )
);

create table if not exists public.fixed_time (
  id bigint generated always as identity primary key,
  training_group_id bigint not null references public.training_group(id) on delete cascade,
  weekday integer not null,
  start_time integer not null,
  end_time integer not null,
  constraint fixed_time_weekday_chk check (weekday between 1 and 7),
  constraint fixed_time_time_chk check (start_time >= 0 and end_time > start_time),
  unique (training_group_id, weekday, start_time, end_time)
);

create table if not exists public.fixed_time_lane (
  fixed_time_id bigint not null references public.fixed_time(id) on delete cascade,
  lane_id bigint not null references public.lane(id) on delete cascade,
  primary key (fixed_time_id, lane_id)
);

create table if not exists public.member_auth_identity (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  member_id varchar references public.member(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.member_dfs_session (
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  encrypted_cookies text not null,
  expires_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (auth_user_id, device_id)
);

create index if not exists idx_member_shooting_club_id on public.member(shooting_club_id);
create index if not exists idx_volunteer_list_shooting_club_id on public.volunteer_list(shooting_club_id);
create index if not exists idx_volunteer_task_volunteer_list_id on public.volunteer_task(volunteer_list_id);
create index if not exists idx_member_volunteer_task_task_id on public.member_volunteer_task(volunteer_task_id);
create index if not exists idx_training_group_shooting_club_id on public.training_group(shooting_club_id);
create index if not exists idx_lane_shooting_club_id on public.lane(shooting_club_id);
create index if not exists idx_reservation_member_id on public.reservation(member_id);
create index if not exists idx_reservation_training_group_id on public.reservation(training_group_id);
create index if not exists idx_reservation_lane_id on public.reservation(lane_id);
create index if not exists idx_fixed_time_training_group_id on public.fixed_time(training_group_id);
create index if not exists idx_fixed_time_lane_lane_id on public.fixed_time_lane(lane_id);
create index if not exists idx_member_auth_identity_member_id on public.member_auth_identity(member_id);
create index if not exists idx_member_dfs_session_expires_at on public.member_dfs_session(expires_at);
