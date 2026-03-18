alter table public.member_volunteer_task
add column if not exists completed_at timestamptz;

update public.member_volunteer_task as member_task
set completed_at = coalesce(member_task.completed_at, timezone('utc', now()))
from public.volunteer_task as task
where task.id = member_task.volunteer_task_id
  and task.is_completed = true;

create index if not exists idx_member_volunteer_task_member_completed
on public.member_volunteer_task(member_id, completed_at desc);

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

revoke all on function public.set_dugnad_task_completion(bigint, boolean) from public;
grant execute on function public.set_dugnad_task_completion(bigint, boolean) to authenticated;
