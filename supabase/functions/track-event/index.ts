import { corsHeaders } from '../_shared/cors.ts';
import { validateApiKeyRequest } from '../_shared/auth.ts';

const ALLOWED_EVENTS = ['widget_loaded', 'widget_opened', 'cta_clicked'];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method tidak diizinkan' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const validation = await validateApiKeyRequest(req);

  if (validation.error || !validation.data) {
    return new Response(JSON.stringify({ error: validation.error }), {
      status: validation.status || 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  let body: { event_type?: string; page_url?: string; metadata?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Format JSON tidak valid.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const eventType = body.event_type?.trim();
  if (!eventType || !ALLOWED_EVENTS.includes(eventType)) {
    return new Response(
      JSON.stringify({
        error: `event_type wajib salah satu dari: ${ALLOWED_EVENTS.join(', ')}`,
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }

  const { apiKeyId, project, supabaseAdmin } = validation.data;

  const { error: insertError } = await supabaseAdmin.from('analytics_events').insert({
    project_id: project.id,
    api_key_id: apiKeyId,
    event_type: eventType,
    page_url: body.page_url || '',
    metadata: body.metadata || {},
  });

  if (insertError) {
    return new Response(JSON.stringify({ error: insertError.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ success: true, event_type: eventType }), {
    status: 201,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});