alter table public.volunteer_task
    add column if not exists estimated_hours integer;

alter table public.volunteer_task
    add column if not exists difficulty integer;

update public.volunteer_task
set
    estimated_hours = coalesce(estimated_hours, workload),
    difficulty = coalesce(difficulty, 2)
where
    estimated_hours is null
   or difficulty is null;

alter table public.volunteer_task
    alter column estimated_hours set default 1;

alter table public.volunteer_task
    alter column difficulty set default 2;

alter table public.volunteer_task
    add constraint volunteer_task_estimated_hours_chk check (estimated_hours > 0);

alter table public.volunteer_task
    add constraint volunteer_task_difficulty_chk check (difficulty between 1 and 3);