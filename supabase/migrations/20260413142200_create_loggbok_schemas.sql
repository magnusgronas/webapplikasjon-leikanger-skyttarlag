
create table if not exists public.loggbok (
    id bigint generated always as identity primary key,
    reservation_id bigint references public.reservation(id) on delete set null,
    skytter_id varchar not null references public.member(id) on delete cascade,
    dato date not null,
    lane_id integer not null,
    log text default null
);

alter table public.reservation add column is_logged boolean default false;