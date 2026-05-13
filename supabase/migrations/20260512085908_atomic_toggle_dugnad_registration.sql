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

revoke all on function public.toggle_dugnad_task_registration(bigint) from public;
grant execute on function public.toggle_dugnad_task_registration(bigint) to authenticated;
