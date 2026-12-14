import { corsHeaders } from '../_shared/cors.ts';
import { validateApiKeyRequest } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  // Tangani browser preflight request
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'GET') {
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

  const { project } = validation.data;

  return new Response(
    JSON.stringify({
      project_id: project.id,
      project_name: project.name,
      widget_config: project.widget_config,
    }),
    {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
});