-- Open account requests. Anyone can sign up through the manage-members edge
-- function; the account starts with is_member = false and approved_at = null,
-- which gives it no council access (is_council() requires is_member or is_admin).
-- The president approves it with update_member(), which stamps approved_at.
-- approved_at tells a pending request (never approved) from a former member.

alter table public.profiles add column approved_at timestamptz;

update public.profiles set approved_at = created_at where is_member or is_admin;

create or replace function public.update_member(p_user_id uuid, p_role public.council_role, p_is_member boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  target public.profiles;
begin
  if not public.is_president() then
    raise exception 'Only the president can approve members or change their roles.' using errcode = '42501';
  end if;

  select * into target from public.profiles where id = p_user_id;
  if not found then
    raise exception 'That account no longer exists.' using errcode = 'P0002';
  end if;

  if target.is_admin and not public.is_admin() then
    raise exception 'Administrator accounts can only be changed by an administrator.' using errcode = '42501';
  end if;

  if target.role = 'PRESIDENT' and (p_role <> 'PRESIDENT' or not p_is_member) and not public.is_admin()
     and (select count(*) from public.profiles where role = 'PRESIDENT' and is_member) <= 1 then
    raise exception 'The council needs at least one president. Appoint another president first.';
  end if;

  update public.profiles
  set role = p_role,
      is_member = p_is_member,
      approved_at = coalesce(approved_at, case when p_is_member then now() end)
  where id = p_user_id;
end;
$$;
