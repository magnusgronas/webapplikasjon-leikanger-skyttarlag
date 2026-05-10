create table if not exists public.info_banner (
    id bigint primary key generated always as identity,
    shooting_club_id bigint not null references public.shooting_club(id) on delete cascade,
    title text not null,
    content text not null,
    type text not null default 'info',
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.info_banner enable row level security;

create policy "Anyone can read info banners"
    on public.info_banner for select
    using (is_active = true);

create policy "Admins can do everything with info banners"
    on public.info_banner for all
    to authenticated
    using (
        public.current_member_is_admin()
        and shooting_club_id = public.current_shooting_club_id()
    )
    with check (
        public.current_member_is_admin()
        and shooting_club_id = public.current_shooting_club_id()
    );

grant select on public.info_banner to authenticated;
grant insert, update, delete on public.info_banner to authenticated;
