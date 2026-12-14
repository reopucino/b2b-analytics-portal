import { supabase } from '../../lib/supabase';
import type { ApiKey } from '../../types/database';

export interface CreateApiKeyResult {
    apiKey: ApiKey;
    rawApiKey: string;
}

// Membuat kunci acak kriptografis: pk_live_ + 32 karakter hex
function generateRawApiKey(): string {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    return `pk_live_${hex}`;
}

// Mengubah rawKey menjadi hash SHA-256 (format hex)
async function hashApiKey(rawApiKey: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(rawApiKey);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// 1. Ambil daftar API Key milik suatu proyek
export async function getApiKeys(projectId: string): Promise<ApiKey[]> {
    const { data, error } = await supabase
        .from('api_keys')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

    if (error || !data) {
        throw new Error('Failed to fetch API keys '+ error?.message);
    }

    return (data ?? []) as ApiKey[];
}

// 2. Buat API Key baru: simpan prefix & hash ke DB, kembalikan rawKey sekali saja
export async function createApiKey(
    projectId: string,
    label: string
): Promise<CreateApiKeyResult> {
    const rawApiKey = generateRawApiKey();
    const keyPrefix = rawApiKey.slice(0, 15); // Contoh: "pk_live_9a2f4c1"
    const hashedApiKey = await hashApiKey(rawApiKey);
    const { data, error } = await supabase
        .from('api_keys')
        .insert({
            project_id: projectId,
            label : label.trim(),
            key_prefix: keyPrefix,
            key_hash: hashedApiKey,
            
        })
        .select()
        .single();

    if (error || !data) {
        throw new Error('Failed to create API key' + error?.message);
    }

    return { apiKey: data as ApiKey, rawApiKey };
}

// 3. Cabut (revoke) akses API Key agar tidak lagi valid saat dipakai widget
export async function revokeApiKey(keyId: string): Promise<ApiKey> {
    const { data, error } = await supabase
        .from('api_keys')
        .update({ status: 'revoked' })
        .eq('id', keyId)
        .select()
        .single();

    if (error || !data) {
        throw new Error('Failed to revoke API key' + error?.message);
    }

    return data as ApiKey;
}