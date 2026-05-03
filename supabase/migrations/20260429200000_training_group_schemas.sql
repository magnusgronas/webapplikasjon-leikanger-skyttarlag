create table if not exists public.training_group_member (
    training_group_id integer references training_group(id) on delete cascade,
    member_id varchar references member(id) on delete cascade,
    primary key (training_group_id, member_id)
);

create table if not exists public.training_group_schedule (
    id serial primary key,
    training_group_id integer references training_group(id) on delete cascade not null,
    lane_id integer references lanes(id) on delete cascade not null,
    day_of_week integer not null check (day_of_week between 1 and 7),
    start_time time not null,
    end_time time not null
    target_start integer not null
    target_end integer not null
);

alter table public.training_group
    add column if not exists description text default null


alter table public.reservation 
    drop column if exists is_group_reservation;

alter table public.reservation 
    alter column member_id drop not null;

alter table public.reservation
    drop constraint reservasjon_gruppe_id_fkey;

alter table public.reservation 
    add constraint reservasjon_gruppe_id_fkey 
    foreign key (training_group_id) 
    references training_group(id) 
    on delete cascade;

alter table public.reservation
    add constraint check_reservation_owner
    check (
        (member_id is not null and training_group_id is null) 
        or 
        (member_id is null and training_group_id is not null)
    );
