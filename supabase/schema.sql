create schema if not exists intern;
revoke all on schema intern from public, anon, authenticated;

create table intern.antworten (
  id uuid primary key default gen_random_uuid(),
  antwort jsonb not null,
  am timestamptz not null default now(),
  status text not null default 'offen' check (status in ('offen','erledigt')),
  einwilligung jsonb,
  beispiel boolean not null default false
);
create table intern.freigaben (ort text primary key, am timestamptz);
create table intern.zugaenge (hash text primary key, name text not null, angelegt timestamptz not null default now());
alter table intern.antworten enable row level security;
alter table intern.freigaben enable row level security;
alter table intern.zugaenge enable row level security;

create function intern.pruefe_zugang(p_schluessel text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_schluessel is null or length(p_schluessel) > 200 or not exists (
    select 1 from intern.zugaenge z where z.hash = encode(sha256(convert_to(p_schluessel, 'UTF8')), 'hex')
  ) then raise exception 'kein Zugang' using errcode = '42501'; end if;
end $$;
revoke all on function intern.pruefe_zugang(text) from public, anon, authenticated;

create function public.antwort_abgeben(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare x jsonb := p -> 'antwort'; a jsonb := '{}'::jsonb; k text;
begin
  if p is null or octet_length(p::text) > 8000 or jsonb_typeof(x) is distinct from 'object' then
    raise exception 'ungueltige Angaben' using errcode = '22023'; end if;
  foreach k in array array['q1','q2','q4','q5','q6','q7','q8','q10','q11','q12','q13'] loop
    a := a || jsonb_build_object(k, left(coalesce(x ->> k, ''), 200));
  end loop;
  foreach k in array array['q3','q9'] loop
    a := a || jsonb_build_object(k, case when jsonb_typeof(x -> k) = 'array'
      then (select coalesce(jsonb_agg(left(t.v, 200)), '[]'::jsonb) from (select v from jsonb_array_elements_text(x -> k) v limit 8) t)
      else '[]'::jsonb end);
  end loop;
  if a ->> 'q1' = '' or a ->> 'q2' = '' or a ->> 'q13' !~ '^\S+@\S+\.\S+$' then
    raise exception 'Pflichtangaben fehlen' using errcode = '22023'; end if;
  delete from intern.antworten where not beispiel and am < now() - interval '30 days';
  if (select count(*) from intern.antworten where am > now() - interval '1 day' and not beispiel) >= 200 then
    raise exception 'Tageslimit der Demo erreicht' using errcode = '54000'; end if;
  insert into intern.antworten (antwort, einwilligung)
  values (a, case when p ->> 'einwilligung' is not null then jsonb_build_object('text', left(p ->> 'einwilligung', 500), 'am', now()) end);
end $$;

create function public.dashboard_lesen(p_schluessel text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform intern.pruefe_zugang(p_schluessel);
  delete from intern.antworten where not beispiel and am < now() - interval '30 days';
  return jsonb_build_object(
    'antworten', (select coalesce(jsonb_agg(to_jsonb(t) order by t.am), '[]'::jsonb) from intern.antworten t),
    'freigaben', (select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from intern.freigaben f));
end $$;

create function public.dashboard_status(p_schluessel text, p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform intern.pruefe_zugang(p_schluessel);
  update intern.antworten set status = p_status where id = p_id;
end $$;

create function public.dashboard_freigabe(p_schluessel text, p_ort text, p_an boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform intern.pruefe_zugang(p_schluessel);
  if p_ort !~ '^[a-z]{2,30}$' then raise exception 'ungueltiger Standort' using errcode = '22023'; end if;
  insert into intern.freigaben (ort, am) values (p_ort, case when p_an then now() end)
  on conflict (ort) do update set am = excluded.am;
end $$;

revoke all on function public.antwort_abgeben(jsonb), public.dashboard_lesen(text), public.dashboard_status(text, uuid, text), public.dashboard_freigabe(text, text, boolean) from public, authenticated;
grant execute on function public.antwort_abgeben(jsonb), public.dashboard_lesen(text), public.dashboard_status(text, uuid, text), public.dashboard_freigabe(text, text, boolean) to anon;

create extension if not exists pg_cron;
select cron.schedule('demo-loeschen', '17 3 * * *', $$delete from intern.antworten where not beispiel and am < now() - interval '30 days'$$);
