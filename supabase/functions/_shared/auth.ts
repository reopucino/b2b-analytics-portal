import { createClient } from 'npm:@supabase/supabase-js@2';

export interface ValidatedContext {
  apiKeyId: string;
  project: {
    id: string;
    name: string;
    allowed_domains: string[];
    widget_config: Record<string, unknown>;
    is_active: boolean;
  };
  supabaseAdmin: ReturnType<typeof createClient>;
}

async function hashApiKey(rawKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(rawKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function extractRequestHost(req: Request): string | null {
  const simulatedDomain = req.headers.get('x-simulated-domain')?.trim();
  if (simulatedDomain) {
    return simulatedDomain.replace(/^https?:\/\//, '').split('/')[0].toLowerCase();
  }

  const origin = req.headers.get('origin') || req.headers.get('referer');
  if (!origin) return null;

  try {
    return new URL(origin).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export async function validateApiKeyRequest(
  req: Request
): Promise<{ data?: ValidatedContext; error?: string; status?: number }> {
  const rawKey = req.headers.get('x-api-key')?.trim();

  if (!rawKey || !rawKey.startsWith('pk_live_')) {
    return { error: 'Header x-api-key tidak ditemukan atau format tidak valid.', status: 401 };
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

  const keyHash = await hashApiKey(rawKey);

  const { data: keyRecord, error } = await supabaseAdmin
    .from('api_keys')
    .select(`
      id,
      status,
      project_id,
      projects (
        id,
        name,
        allowed_domains,
        widget_config,
        is_active
      )
    `)
    .eq('key_hash', keyHash)
    .single();

  if (error || !keyRecord) {
    return { error: 'API Key tidak dikenali.', status: 401 };
  }

  if (keyRecord.status !== 'active') {
    return { error: 'API Key sudah dicabut (revoked).', status: 403 };
  }

  const project = Array.isArray(keyRecord.projects)
    ? keyRecord.projects[0]
    : keyRecord.projects;

  if (!project || !project.is_active) {
    return { error: 'Proyek sedang dinonaktifkan oleh pemilik.', status: 403 };
  }

  // Validasi Allowed Domains jika daftar domain diisi
  if (Array.isArray(project.allowed_domains) && project.allowed_domains.length > 0) {
    const requestHost = extractRequestHost(req);
    const normalizedAllowed = project.allowed_domains.map((d: string) =>
      d.toLowerCase().split(':')[0]
    );

    if (!requestHost || !normalizedAllowed.includes(requestHost.split(':')[0])) {
      return {
        error: `Domain "${requestHost || 'unknown'}" tidak terdaftar pada allowed_domains proyek ini.`,
        status: 403,
      };
    }
  }

  // Perbarui stempel waktu terakhir digunakan
  await supabaseAdmin
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', keyRecord.id);

  return {
    data: {
      apiKeyId: keyRecord.id,
      project,
      supabaseAdmin,
    },
  };
}