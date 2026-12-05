import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { LocalizedText } from '@/components/localized-text';
import { isProjectId, projectPath } from '@/lib/project-path';
import { readSavedProject } from '@/lib/saved-project';
import { createClient } from '@/lib/supabase/server';
import { getAuthPageHref } from '@/lib/tool-return';
import { ProjectEditor } from '../project-editor';
import '../../../home.css';
import '../estimate-workspace.css';
import '../project-progress.css';

export default async function SavedProjectPage({ params, searchParams }: { params: { id: string }; searchParams: { edit?: string | string[] } }) {
  const { id } = params;
  if (!isProjectId(id)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(getAuthPageHref('/login', projectPath(id)));

  const { data, error } = await supabase.from('projects').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (error) {
    return (
      <div className="buildspace-home saved-estimate-page">
        <Link href="/dashboard#saved-projects" className="estimate-back">
          <ArrowLeft size={16} aria-hidden="true" /><LocalizedText en="Back to saved projects" hi="सहेजे गए प्रोजेक्ट पर लौटें" />
        </Link>
        <section className="estimate-error" aria-labelledby="estimate-load-heading">
          <h1 id="estimate-load-heading" className="text-4xl"><LocalizedText en="Estimate unavailable" hi="अनुमान उपलब्ध नहीं है" /></h1>
          <p role="alert"><LocalizedText en="The saved estimate could not be loaded." hi="सहेजा गया अनुमान लोड नहीं हो सका।" /></p>
          <a href={projectPath(id)} className="estimate-button"><RefreshCw size={16} aria-hidden="true" /><LocalizedText en="Try again" hi="फिर कोशिश करें" /></a>
        </section>
      </div>
    );
  }
  if (!data) notFound();

  const edit = searchParams.edit === '1';
  return <ProjectEditor key={`${id}-${edit}`} saved={readSavedProject(data)} startEditing={edit} />;
}
