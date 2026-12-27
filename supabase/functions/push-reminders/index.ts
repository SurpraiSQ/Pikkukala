import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

// This endpoint is called by the database scheduler, authenticated with a
// one-use ticket. It never accepts endpoint URLs from requests.
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const ticket = req.headers.get('x-push-ticket') || '';
  const { data: authorized, error: ticketError } = await db.rpc('push_consume_ticket', {p_token:ticket});
  if (ticketError || !authorized) return new Response('Unauthorized', {status: 401});
  const { data: secrets, error: secretError } = await db.rpc('push_server_secrets');
  if (secretError || !secrets?.pikkukala_push_private || !secrets?.pikkukala_push_public) return new Response('Not configured', {status: 503});
  webpush.setVapidDetails('https://pikkukala.surprais23.workers.dev', secrets.pikkukala_push_public, secrets.pikkukala_push_private);
  const { data: jobs, error } = await db.rpc('push_claim_jobs');
  if (error) return new Response('Could not claim jobs', {status: 500});
  for (const job of jobs || []) {
    let result = 'retry';
    const { data: valid, error: validationError } = await db.rpc('push_job_still_valid', {p_job_id:job.job_id});
    if (validationError || !valid) continue;
    try {
      const target = new URL(job.endpoint);
      // Only established push providers; disallow credentials, ports and redirects.
      if (target.protocol !== 'https:' || target.username || target.password || target.port || !['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(target.hostname)) {
        result = 'gone';
      } else {
        await webpush.sendNotification({endpoint:job.endpoint,keys:{p256dh:job.p256dh,auth:job.auth_key}}, JSON.stringify({title:'Pikkukala',body:`Lesson in ${job.offset_minutes} minutes`,url:'/'}), {TTL: 90, timeout: 10000});
        result = 'sent';
      }
    } catch (e) {
      const status = (e as {statusCode?:number})?.statusCode;
      if (status === 404 || status === 410) result = 'gone';
    }
    await db.rpc('push_finish_job',{p_job_id:job.job_id,p_result:result});
  }
  return new Response(JSON.stringify({processed:(jobs || []).length}), {headers:{'content-type':'application/json'}});
});
