create table if not exists public.document (
    id bigint generated always as identity primary key,
    shooting_club_id bigint not null references public.shooting_club(id) on delete cascade,
    name varchar not null,
    category varchar,
    path text not null,
    created_at timestamptz not null default timezone('utc', now()),
    updated_at timestamptz not null default timezone('utc', now()),
    unique (shooting_club_id, name)
    );

alter table public.document enable row level security;

grant select on public.document to authenticated;
grant insert, update, delete on public.document to authenticated;

create policy document_select_current_club
on public.document
for select
to authenticated
using (shooting_club_id = public.current_shooting_club_id());

create policy document_insert_admin_current_club
on public.document
for insert
to authenticated
with check (
  public.current_member_is_admin()
  and shooting_club_id = public.current_shooting_club_id()
);

create policy document_update_admin_current_club
on public.document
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

create policy document_delete_admin_current_club
on public.document
for delete
to authenticated
using (
  public.current_member_is_admin()
  and shooting_club_id = public.current_shooting_club_id()
);

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
    on conflict (id) do nothing;

create policy documents_read_current_club
on storage.objects
for select
to authenticated
using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = 'club'
    and (storage.foldername(name))[2] = public.current_shooting_club_id()::text
    );

create policy documents_write_admin_current_club
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'documents'
  and public.current_member_is_admin()
  and (storage.foldername(name))[1] = 'club'
  and (storage.foldername(name))[2] = public.current_shooting_club_id()::text
);

create policy documents_update_admin_current_club
on storage.objects
for update
to authenticated
using (
    bucket_id = 'documents'
    and public.current_member_is_admin()
    and (storage.foldername(name))[1] = 'club'
    and (storage.foldername(name))[2] = public.current_shooting_club_id()::text
    )
with check (
    bucket_id = 'documents'
    and public.current_member_is_admin()
    and (storage.foldername(name))[1] = 'club'
    and (storage.foldername(name))[2] = public.current_shooting_club_id()::text
    );

create policy documents_delete_admin_current_club
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'documents'
  and public.current_member_is_admin()
  and (storage.foldername(name))[1] = 'club'
  and (storage.foldername(name))[2] = public.current_shooting_club_id()::text
);