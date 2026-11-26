-- Dean's list years are academic-year start years, as the college names its files:
-- "fall 2021" and "spring 2021" are the two semesters of 2021/2022, so spring sorts after fall.
create or replace function public.term_sort_key(p_semester text, p_year integer) returns integer
language sql immutable as $$
  select p_year * 2 + case p_semester when 'spring' then 1 else 0 end;
$$;
