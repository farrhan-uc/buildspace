'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, FolderClosed, Pencil, Plus, Trash2 } from 'lucide-react';
import { useLanguage } from '@/components/language-provider';
import { projectEditPath, projectPath } from '@/lib/project-path';
import { deleteSavedProject } from '../projects/actions';
import type { DashboardProject, summarizeProjects } from './dashboard-data';

type DashboardProps = {
  projects: DashboardProject[];
  name?: string;
  summary?: ReturnType<typeof summarizeProjects>;
  page: number;
  pageCount: number;
  offset: number;
};

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const quantity = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

function dashboardHref(page: number): '/dashboard#saved-projects' | `/dashboard?page=${number}#saved-projects` {
  return page === 1 ? '/dashboard#saved-projects' : `/dashboard?page=${page}#saved-projects`;
}

export function DashboardContent({ projects, name, summary, page, pageCount, offset }: DashboardProps) {
  const { l, t, locale } = useLanguage();
  const date = new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' });
  const projectLabel = l('Project', 'प्रोजेक्ट');
  const areaLabel = l('Built-up area', 'निर्मित क्षेत्रफल');
  const estimateLabel = l('Saved estimate', 'सहेजा गया अनुमान');
  const dateLabel = l('Last updated', 'आखिरी बदलाव');
  const dialog = useRef<HTMLDialogElement>(null);
  const projectSection = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<DashboardProject>();
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<'expired' | 'error'>();
  const [feedback, setFeedback] = useState<'deleted' | 'files-pending' | 'missing'>();

  async function confirmDelete() {
    if (!selected || deleting) return;
    setDeleting(true);
    setDeleteError(undefined);
    try {
      const status = await deleteSavedProject(selected.id);
      if (status === 'error' || status === 'expired') {
        setDeleteError(status);
        return;
      }
      dialog.current?.close();
      setFeedback(status);
      projectSection.current?.focus({ preventScroll: true });
    } catch {
      setDeleteError('error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="buildspace-home dashboard-page">
      <div className="home-container dashboard-container">
        <header className="dashboard-masthead">
          <div>
            <h1>{t('dashboard')}</h1>
            <p>{name ? l(`Welcome back, ${name}.`, `स्वागत है, ${name}।`) : l('Review your saved projects and estimates.', 'अपने सहेजे गए प्रोजेक्ट और लागत अनुमान देखें।')}</p>
          </div>
          <Link href="/projects/new" className="home-button home-button-accent">
            <Plus size={18} aria-hidden="true" />{t('newProject')}
          </Link>
        </header>

        {!summary ? (
          <div className="dashboard-feedback">
            <p role="alert">{l('Your saved projects could not be loaded.', 'आपके सहेजे गए प्रोजेक्ट लोड नहीं हो सके।')}</p>
            <a className="home-text-link" href="/dashboard">{l('Try again', 'फिर कोशिश करें')} <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
        ) : (
          <>
            <section className="dashboard-overview" aria-labelledby="dashboard-estimate-heading">
              <h2 id="dashboard-estimate-heading">{l('Estimate summary', 'लागत अनुमानों का सारांश')}</h2>
              <dl className="dashboard-metrics">
                <div className="dashboard-metric dashboard-metric-primary">
                  <dt>{l('Combined estimate', 'कुल अनुमानित लागत')}</dt>
                  <dd className="dashboard-metric-value">{summary.estimateCount ? money.format(summary.estimateTotal) : '—'}</dd>
                  <dd className="dashboard-metric-detail">
                    {summary.projectCount
                      ? l(`Includes saved costs from ${summary.estimateCount} of ${summary.projectCount} projects.`, `${summary.projectCount} में से ${summary.estimateCount} प्रोजेक्ट के सहेजे गए लागत अनुमानों पर आधारित।`)
                      : l('Save an estimate to see your total here.', 'कुल लागत यहाँ देखने के लिए एक अनुमान सहेजें।')}
                  </dd>
                </div>
                <div className="dashboard-metric">
                  <dt>{l('Saved projects', 'सहेजे गए प्रोजेक्ट')}</dt>
                  <dd className="dashboard-metric-value">{quantity.format(summary.projectCount)}</dd>
                  {summary.projectCount > 0 && <dd><a className="home-text-link" href="#saved-projects">{l('View projects', 'प्रोजेक्ट देखें')} <ArrowDown size={15} aria-hidden="true" /></a></dd>}
                </div>
                <div className="dashboard-metric">
                  <dt>{l('Latest project update', 'प्रोजेक्ट का ताज़ा बदलाव')}</dt>
                  <dd className="dashboard-metric-value dashboard-metric-date">
                    {summary.latest?.updatedAt ? <time dateTime={summary.latest.updatedAt}>{date.format(new Date(summary.latest.updatedAt))}</time> : '—'}
                  </dd>
                  {summary.latest && <dd className="dashboard-metric-detail dashboard-latest-name" dir="auto">{summary.latest.name}</dd>}
                </div>
              </dl>
            </section>

            <section ref={projectSection} id="saved-projects" className="dashboard-projects" aria-labelledby="dashboard-projects-heading" tabIndex={-1}>
              <header className="dashboard-projects-heading">
                <h2 id="dashboard-projects-heading">{l('Saved projects', 'सहेजे गए प्रोजेक्ट')}</h2>
                {projects.length > 0 && (
                  <p>{l(
                    `${quantity.format(offset + 1)}–${quantity.format(offset + projects.length)} of ${quantity.format(summary.projectCount)} · Most recently updated first`,
                    `${quantity.format(summary.projectCount)} में से ${quantity.format(offset + 1)}–${quantity.format(offset + projects.length)} · ताज़ा बदलाव वाले पहले`,
                  )}</p>
                )}
              </header>
              {feedback && <p className="dashboard-action-feedback" role="status">
                {feedback === 'deleted' && l('Project deleted.', 'प्रोजेक्ट हटा दिया गया।')}
                {feedback === 'missing' && l('This project is no longer available.', 'यह प्रोजेक्ट अब उपलब्ध नहीं है।')}
                {feedback === 'files-pending' && l('Project deleted. Some private files could not be removed from storage.', 'प्रोजेक्ट हटा दिया गया। स्टोरेज से कुछ निजी फ़ाइलें हटाई नहीं जा सकीं।')}
              </p>}
              {projects.length ? (
                <div className="dashboard-project-panel">
                  <div className="dashboard-project-columns" aria-hidden="true">
                    <span>{projectLabel}</span>
                    <div><span>{areaLabel}</span><span>{estimateLabel}</span><span>{dateLabel}</span></div>
                    <span className="dashboard-actions-label">{l('Actions', 'कार्रवाइयाँ')}</span>
                  </div>
                  <ul className="dashboard-project-list">
                    {projects.map((project) => (
                      <li className="dashboard-project" key={project.id}>
                        <div className="dashboard-project-identity">
                          <span className="dashboard-project-icon"><FolderClosed size={19} aria-hidden="true" /></span>
                          <div>
                            <h3 dir="auto">
                              <Link className="dashboard-project-link" href={projectPath(project.id)} prefetch={false}>
                                {project.name} <ArrowUpRight size={15} aria-hidden="true" />
                              </Link>
                            </h3>
                            {project.location && <p dir="auto">{project.location}</p>}
                          </div>
                        </div>
                        <dl className="dashboard-project-data">
                          <div>
                            <dt>{areaLabel}</dt>
                            <dd>{project.area ? `${quantity.format(project.area)} ${l('sq ft', 'वर्ग फुट')}` : '—'}</dd>
                          </div>
                          <div>
                            <dt>{estimateLabel}</dt>
                            <dd className="dashboard-project-cost">{project.estimate === null ? '—' : money.format(project.estimate)}</dd>
                          </div>
                          <div>
                            <dt>{dateLabel}</dt>
                            <dd>{project.updatedAt ? <time dateTime={project.updatedAt}>{date.format(new Date(project.updatedAt))}</time> : '—'}</dd>
                          </div>
                        </dl>
                        <div className="dashboard-project-actions">
                          <Link href={projectEditPath(project.id)} prefetch={false} className="dashboard-project-action" aria-label={l(`Edit ${project.name}`, `${project.name} संपादित करें`)}>
                            <Pencil size={15} aria-hidden="true" />{l('Edit', 'संपादित करें')}
                          </Link>
                          <button type="button" className="dashboard-project-action dashboard-project-delete" aria-label={l(`Delete ${project.name}`, `${project.name} हटाएँ`)}
                            onClick={() => { setSelected(project); setDeleteError(undefined); setFeedback(undefined); dialog.current?.showModal(); }}>
                            <Trash2 size={15} aria-hidden="true" />{l('Delete', 'हटाएँ')}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {pageCount > 1 && (
                    <nav className="dashboard-pagination" aria-label={l('Saved projects pages', 'सहेजे गए प्रोजेक्ट के पेज')}>
                      {page > 1 && <Link href={dashboardHref(page - 1)} rel="prev" className="home-text-link"><ArrowLeft size={16} aria-hidden="true" />{l('Previous', 'पिछला')}</Link>}
                      <span>{l(`Page ${page} of ${pageCount}`, `${pageCount} में से पेज ${page}`)}</span>
                      {page < pageCount && <Link href={dashboardHref(page + 1)} rel="next" className="home-text-link">{l('Next', 'अगला')}<ArrowRight size={16} aria-hidden="true" /></Link>}
                    </nav>
                  )}
                </div>
              ) : (
                <div className="dashboard-empty">
                  <div className="dashboard-empty-copy">
                    <h3>{l('No saved projects yet', 'अभी कोई प्रोजेक्ट सहेजा नहीं गया है')}</h3>
                    <p>{l('Create a project and save the estimate to see its cost and built-up area here.', 'प्रोजेक्ट बनाएँ और अनुमान सहेजें। उसकी लागत और निर्मित क्षेत्रफल यहाँ दिखेंगे।')}</p>
                    <Link href="/projects/new" className="home-text-link">{l('Start an estimate', 'लागत अनुमान शुरू करें')} <ArrowRight size={16} aria-hidden="true" /></Link>
                  </div>
                  <div className="dashboard-empty-image">
                    <Image src="/images/buildspace/kota-home.webp" alt="" fill sizes="(max-width: 620px) 100vw, 355px" />
                  </div>
                </div>
              )}
            </section>
            <dialog ref={dialog} className="dashboard-delete-dialog" aria-labelledby="delete-project-heading" aria-describedby="delete-project-description"
              onCancel={(event) => { if (deleting) event.preventDefault(); }}>
              <h2 id="delete-project-heading">{l('Delete project?', 'प्रोजेक्ट हटाएँ?')}</h2>
              <p id="delete-project-description">
                {l('Permanently delete', 'स्थायी रूप से हटाएँ')} <strong dir="auto">{selected?.name}</strong>{l(' and its estimate, stage expenses, photos, and receipts.', ' और उसके अनुमान, चरणों के खर्च, तस्वीरें और रसीदें।')}
              </p>
              {deleteError && <p role="alert">{deleteError === 'expired'
                ? l('Your session expired. Sign in again to delete this project.', 'आपका सत्र समाप्त हो गया है। प्रोजेक्ट हटाने के लिए दोबारा साइन इन करें।')
                : l('The project could not be deleted. Try again.', 'प्रोजेक्ट हटाया नहीं जा सका। फिर कोशिश करें।')}</p>}
              <div className="dashboard-dialog-actions">
                <button autoFocus type="button" className="dashboard-project-action" disabled={deleting} onClick={() => dialog.current?.close()}>{l('Cancel', 'रद्द करें')}</button>
                <button type="button" className="home-button home-button-accent" disabled={deleting} onClick={() => void confirmDelete()}>
                  <Trash2 size={16} aria-hidden="true" />{deleting ? l('Deleting…', 'हटाया जा रहा है…') : l('Delete project', 'प्रोजेक्ट हटाएँ')}
                </button>
              </div>
            </dialog>
          </>
        )}
      </div>
    </div>
  );
}
