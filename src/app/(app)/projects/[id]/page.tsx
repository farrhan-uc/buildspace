import { notFound, redirect } from 'next/navigation';
import { LocalizedText } from '@/components/localized-text';
import { isProjectId, projectPath } from '@/lib/project-path';
import { readSavedProject } from '@/lib/saved-project';
import { createClient } from '@/lib/supabase/server';
import { getAuthPageHref } from '@/lib/tool-return';
import { ProjectEditor } from '../project-editor';
import '../../../home.css';
import './saved-estimate.css';

export default async function SavedProjectPage({ params }: { params: { id: string } }) {
  const { id } = params;
  if (!isProjectId(id)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(getAuthPageHref('/login', projectPath(id)));

  const { data, error } = await supabase.from('projects').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="text-4xl font-semibold text-paper"><LocalizedText en="Estimate unavailable" hi="अनुमान उपलब्ध नहीं है" /></h1>
        <p className="mt-4 text-slate-300" role="alert"><LocalizedText en="The saved estimate could not be loaded." hi="सहेजा गया अनुमान लोड नहीं हो सका।" /></p>
        <a href={projectPath(id)} className="mt-3 inline-flex min-h-11 items-center text-brass underline"><LocalizedText en="Try again" hi="फिर कोशिश करें" /></a>
      </div>
    );
  }
  if (!data) notFound();

  return <ProjectEditor key={id} saved={readSavedProject(data)} />;
}
