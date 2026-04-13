create table if not exists public.loggbok (
    id bigint generated always as identity primary key,
    skytter_id varchar not null on delete cascade,
    date timestamptz default now(),
    log text,
    foreign key (skytter_id) references member(id)
);