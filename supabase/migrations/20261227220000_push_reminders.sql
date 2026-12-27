-- Additive, owner-isolated Web Push data; existing lessons remain unchanged.
alter table public.lessons add column if not exists reminder_offsets integer[] not null default '{}';
alter table public.lessons add constraint lessons_reminder_offsets_valid check (cardinality(reminder_offsets) <= 20 and array_position(reminder_offsets, null) is null and 0 < all(reminder_offsets) and 10080 >= all(reminder_offsets));
create table public.push_settings (
 owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 default_offsets integer[] not null default '{}',
 check (default_offsets <@ array[15,30,60,120] and array_position(default_offsets,null) is null)
);
create table public.push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 endpoint text not null unique check (length(endpoint) between 20 and 2048),
 p256dh text not null check (length(p256dh) between 40 and 200),
 auth_key text not null check (length(auth_key) between 10 and 200),
 created_at timestamptz not null default now()
);
alter table public.push_settings enable row level security;
alter table public.push_subscriptions enable row level security;
create policy push_settings_owner on public.push_settings for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy push_subscriptions_owner on public.push_subscriptions for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.push_settings, public.push_subscriptions from public, anon;
grant select, insert, update, delete on public.push_settings, public.push_subscriptions to authenticated;
create table public.push_delivery_jobs (
 id bigint generated always as identity primary key,
 subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
 lesson_id uuid not null references public.lessons(id) on delete cascade,
 starts_at timestamptz not null,
 offset_minutes integer not null,
 attempts integer not null default 0,
 leased_until timestamptz,
 delivered_at timestamptz,
 unique(subscription_id,lesson_id,starts_at,offset_minutes)
);
alter table public.push_delivery_jobs enable row level security;
revoke all on public.push_delivery_jobs from public, anon, authenticated;
create or replace function public.push_claim_jobs() returns table(job_id bigint, endpoint text, p256dh text, auth_key text, lesson_id uuid, starts_at timestamptz, offset_minutes integer) language plpgsql security definer set search_path = '' as $$
begin
 delete from public.push_delivery_jobs old_job where old_job.starts_at < now()-interval '30 days';
 insert into public.push_delivery_jobs (subscription_id,lesson_id,starts_at,offset_minutes)
 select s.id,l.id,l.starts_at,o.minutes
 from public.lessons l
 join public.push_settings p on p.owner_id=l.owner_id and p.enabled
 join public.push_subscriptions s on s.owner_id=l.owner_id
 cross join lateral (select distinct unnest(p.default_offsets || l.reminder_offsets) as minutes) o
 where l.status='scheduled' and l.starts_at > now()
 and l.starts_at - make_interval(mins=>o.minutes) between now()-interval '3 minutes' and now()
 on conflict do nothing;
 return query with candidates as (
  select j.id from public.push_delivery_jobs j
  join public.push_subscriptions s on s.id=j.subscription_id
  join public.push_settings p on p.owner_id=s.owner_id and p.enabled
  join public.lessons l on l.id=j.lesson_id and l.owner_id=s.owner_id and l.status='scheduled' and l.starts_at=j.starts_at
  where j.delivered_at is null and j.attempts < 3 and coalesce(j.leased_until,'-infinity') < now()
   and j.starts_at > now() and j.starts_at-make_interval(mins=>j.offset_minutes) > now()-interval '3 minutes'
   and (j.offset_minutes=any(p.default_offsets) or j.offset_minutes=any(l.reminder_offsets))
  order by j.id for update of j skip locked limit 100
 ), claimed as (
  update public.push_delivery_jobs j set attempts=j.attempts+1,leased_until=now()+interval '45 seconds'
  from candidates c where j.id=c.id returning j.*
 ) select j.id,s.endpoint,s.p256dh,s.auth_key,j.lesson_id,j.starts_at,j.offset_minutes
 from claimed j join public.push_subscriptions s on s.id=j.subscription_id;
end $$;
create or replace function public.push_finish_job(p_job_id bigint,p_result text) returns void language plpgsql security definer set search_path='' as $$
begin
 if p_result='gone' then delete from public.push_subscriptions where id=(select subscription_id from public.push_delivery_jobs where id=p_job_id);
 elsif p_result='sent' then update public.push_delivery_jobs set delivered_at=now() where id=p_job_id;
 elsif p_result='retry' then update public.push_delivery_jobs set leased_until=now()+interval '30 seconds' where id=p_job_id;
 end if;
end $$;
create or replace function public.push_server_secrets() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_object_agg(name,decrypted_secret) from vault.decrypted_secrets where name in ('pikkukala_push_private','pikkukala_push_public','pikkukala_push_cron')
$$;
revoke all on function public.push_claim_jobs(),public.push_finish_job(bigint,text),public.push_server_secrets() from public, anon, authenticated;
grant execute on function public.push_claim_jobs(),public.push_finish_job(bigint,text),public.push_server_secrets() to service_role;
create or replace function public.push_public_key() returns text language sql security definer set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='pikkukala_push_public' limit 1
$$;
revoke all on function public.push_public_key() from public, anon;
grant execute on function public.push_public_key() to authenticated;

create or replace function public.push_job_still_valid(p_job_id bigint) returns boolean language sql security definer set search_path='' as $$
 select exists(select 1 from public.push_delivery_jobs j join public.push_subscriptions s on s.id=j.subscription_id join public.push_settings p on p.owner_id=s.owner_id and p.enabled join public.lessons l on l.id=j.lesson_id and l.owner_id=s.owner_id where j.id=p_job_id and j.delivered_at is null and l.status='scheduled' and l.starts_at=j.starts_at and l.starts_at>now() and (j.offset_minutes=any(p.default_offsets) or j.offset_minutes=any(l.reminder_offsets)))
$$;
revoke all on function public.push_job_still_valid(bigint) from public,anon,authenticated;
grant execute on function public.push_job_still_valid(bigint) to service_role;
