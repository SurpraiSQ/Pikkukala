-- pg_net's internal queue may be visible to database roles. The scheduler
-- therefore passes a single-use ticket, never a reusable credential.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create table public.push_dispatch_tickets (token_hash bytea primary key, expires_at timestamptz not null);
alter table public.push_dispatch_tickets enable row level security;
revoke all on public.push_dispatch_tickets from public,anon,authenticated;
create or replace function public.push_consume_ticket(p_token text) returns boolean language plpgsql security definer set search_path='' as $$
declare consumed boolean;
begin
 if length(p_token)<>64 or p_token !~ '^[0-9a-f]{64}$' then return false; end if;
 delete from public.push_dispatch_tickets where token_hash=extensions.digest(p_token,'sha256') and expires_at>now() returning true into consumed;
 return coalesce(consumed,false);
end $$;
revoke all on function public.push_consume_ticket(text) from public,anon,authenticated;
grant execute on function public.push_consume_ticket(text) to service_role;
create or replace function public.push_schedule_tick() returns void language plpgsql security definer set search_path='' as $$
declare token text;
begin
 delete from public.push_dispatch_tickets where expires_at<=now();
 token := encode(extensions.gen_random_bytes(32),'hex');
 insert into public.push_dispatch_tickets values (extensions.digest(token,'sha256'),now()+interval '55 seconds');
 perform net.http_post(url:='https://tcsswqrcasoitoeatimc.supabase.co/functions/v1/push-reminders', headers:=jsonb_build_object('Content-Type','application/json','x-push-ticket',token),body:='{}'::jsonb,timeout_milliseconds:=55000);
end $$;
revoke all on function public.push_schedule_tick() from public,anon,authenticated;
select cron.schedule('pikkukala-push-reminders','* * * * *',$cron$select public.push_schedule_tick();$cron$);
create or replace function public.push_server_secrets() returns jsonb language sql security definer set search_path='' as $$
 select jsonb_object_agg(name,decrypted_secret) from vault.decrypted_secrets where name in ('pikkukala_push_private','pikkukala_push_public')
$$;
