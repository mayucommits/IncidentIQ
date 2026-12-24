import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Download, Check, FileText } from 'lucide-react';
import { useResource } from '../hooks/useResource';
import { Badge, ErrorState, InlineError, Loading, PageHeading } from '../components/ui';
import { dateTime, duration, incidentCode } from '../utils/format';
import type { Incident } from '../types';

export function Postmortem() {
  const { id } = useParams(),
    incident = useResource<Incident>('/incidents/' + id),
    report = useResource<{ markdown: string }>('/incidents/' + id + '/postmortem');
  const [raw, setRaw] = useState(false),
    [copied, setCopied] = useState(false),
    [copyError, setCopyError] = useState('');
  if (incident.loading || report.loading) return <Loading />;
  if (incident.error || report.error)
    return (
      <ErrorState
        message={incident.error || report.error}
        retry={() => {
          incident.reload();
          report.reload();
        }}
      />
    );
  if (!incident.data || !report.data) return null;
  const data = incident.data,
    markdown = report.data.markdown;
  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setCopyError('');
    } catch {
      setCopyError('Clipboard access is unavailable. Download the Markdown file instead.');
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = incidentCode(data._id).toLowerCase() + '-postmortem.md';
    anchor.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <Link className="back-link" to={'/incidents/' + id}>
        <ArrowLeft size={16} />
        Back to incident
      </Link>
      <PageHeading
        eyebrow="CAPTURE THE LEARNING"
        title="Incident postmortem"
        description="A structured report, built from the details you documented."
      >
        <button className="button secondary" onClick={download}>
          <Download size={16} />
          Download .md
        </button>
        <button className="button primary" onClick={() => void copy()}>
          {copied ? <Check size={16} /> : <Copy size={16} />}{' '}
          {copied ? 'Copied!' : 'Copy as Markdown'}
        </button>
      </PageHeading>
      <InlineError message={copyError} />
      {data.status !== 'Resolved' && (
        <div className="attention-banner">
          <FileText size={20} />
          <span>This is a draft. The incident is still {data.status.toLowerCase()}.</span>
        </div>
      )}
      <div className="report-switch">
        <button className={!raw ? 'selected' : ''} onClick={() => setRaw(false)}>
          Report preview
        </button>
        <button className={raw ? 'selected' : ''} onClick={() => setRaw(true)}>
          Markdown source
        </button>
      </div>
      {raw ? (
        <pre className="markdown-source">{markdown}</pre>
      ) : (
        <article className="report-paper">
          <div className="report-topline">
            <span>INCIDENTIQ / POSTMORTEM</span>
            <span>{incidentCode(data._id)}</span>
          </div>
          <h1>{data.title}</h1>
          <div className="report-badges">
            <Badge value={data.severity} />
            <Badge value={data.status} />
          </div>
          <dl className="report-overview">
            <div>
              <dt>Affected service</dt>
              <dd>{data.service}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>
                {data.resolvedAt
                  ? duration(
                      (new Date(data.resolvedAt).getTime() - new Date(data.startedAt).getTime()) /
                        60000,
                    )
                  : 'Ongoing'}
              </dd>
            </div>
            <div>
              <dt>Started</dt>
              <dd>{dateTime(data.startedAt)}</dd>
            </div>
            <div>
              <dt>Resolved</dt>
              <dd>{data.resolvedAt ? dateTime(data.resolvedAt) : 'Not yet resolved'}</dd>
            </div>
          </dl>
          <section>
            <h2>
              01 <span>What happened</span>
            </h2>
            <p>{data.description}</p>
          </section>
          <section>
            <h2>
              02 <span>Impact</span>
            </h2>
            <p>{data.impact || 'Not documented yet.'}</p>
          </section>
          <section>
            <h2>
              03 <span>Timeline</span>
            </h2>
            <ol className="report-timeline">
              {data.timeline.map((entry) => (
                <li key={entry._id}>
                  <time>{dateTime(entry.timestamp)}</time>
                  <p>{entry.message}</p>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h2>
              04 <span>Root cause</span>
            </h2>
            <p>{data.rootCause || 'Not documented yet.'}</p>
          </section>
          <section>
            <h2>
              05 <span>Resolution</span>
            </h2>
            <p>{data.resolution || 'Not documented yet.'}</p>
          </section>
          <section>
            <h2>
              06 <span>Action items</span>
            </h2>
            {data.actionItems.length ? (
              data.actionItems.map((action) => (
                <div className="report-action" key={action._id}>
                  <span className={action.completed ? 'checked-box' : 'unchecked-box'}>
                    {action.completed && <Check size={13} />}
                  </span>
                  <div>
                    <strong>{action.task}</strong>
                    <small>
                      {action.owner} · {action.completed ? 'Completed' : 'Pending'}
                    </small>
                  </div>
                </div>
              ))
            ) : (
              <p>No action items recorded.</p>
            )}
          </section>
          <footer>Generated from your incident record · IncidentIQ</footer>
        </article>
      )}
    </>
  );
}
