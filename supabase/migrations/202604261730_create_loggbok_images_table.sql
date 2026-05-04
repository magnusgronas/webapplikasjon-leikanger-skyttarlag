
create table public.loggbok_image (
       id bigint primary key generated always as identity,
       loggbok_id bigint references loggbok(id) on delete cascade,
       image_url text not null,
       created_at timestamptz default now()
);