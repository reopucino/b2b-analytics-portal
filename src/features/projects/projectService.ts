import {supabase} from '../../lib/supabase';
import type { Project, WidgetConfig } from '../../types/database';

export interface UpdateProjectPayload {
  name?: string;
  allowed_domains?: string[];
  widget_config?: WidgetConfig;
  is_active?: boolean;
}

export async function getProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error('Error fetching project: ' + error.message); 
  return (data ?? []) as Project[];
}

export async function getProjectById(
    projectId: string
): Promise<Project> {
    const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

    if (error) throw new Error('Error fetching project: ' + error.message);
    return data as Project;
}

export async function createProject(
    ownerId : string,
    name : string,
    allowedDomains: string[]
): Promise<Project> {
    const { data, error } = await supabase
        .from('projects')
        .insert({
            owner_id: ownerId,
            name : name.trim(),
            allowed_domains: allowedDomains
        })
        .select()
        .single();

    if (error) throw new Error('Error creating project: ' + error.message);
    return data as Project;
}

export async function updateProject(
    projectId: string,
    payload: UpdateProjectPayload
): Promise<Project> {
    const { data, error } = await supabase
        .from('projects')
        .update(payload)
        .eq('id', projectId)
        .select()
        .single();

    if (error) throw new Error('Error updating project: ' + error.message);
    return data as Project;
}

export async function deleteProject(
    projectId: string
): Promise<void> {
    const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId); // eq() means "equals", used to filter rows where 'id' equals projectId

    if (error) throw new Error('Error deleting project: ' + error.message);
}