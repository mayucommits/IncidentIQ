import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock3,
  FileText,
  Pencil,
  Plus,
  Check,
  Trash2,
  Server,
  CalendarDays,
  UserRound,
  Radio,
} from 'lucide-react';
import { useResource } from '../hooks/useResource';
import { useAuth } from '../context/AuthContext';
import { mutate, errorMessage } from '../services/api';
import { Badge, Card, Empty, ErrorState, InlineError, Loading, Modal } from '../components/ui';
import { dateTime, duration, incidentCode, localInput } from '../utils/format';
import type { Incident } from '../types';

export function IncidentDetail() {
  const { id } = useParams(),
    navigate = useNavigate(),
    { user } = useAuth();
  const { data, loading, error, reload, setData } = useResource<Incident>('/incidents/' + id);
  const [tab, setTab] = useState('timeline'),
    [busy, setBusy] = useState(false),
    [saveError, setSaveError] = useState(''),
    [notice, setNotice] = useState(''),
    [deleting, setDeleting] = useState(false);
  async function save(method: 'put' | 'post' | 'patch', suffix: string, body: object) {
    setBusy(true);
    setSaveError('');
    setNotice('');
    try {
      const updated = await mutate<Incident>(method, '/incidents/' + id + suffix, body);
      setData(updated);
      setNotice('Changes saved.');
      return true;
    } catch (error) {
      setSaveError(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function toggleAction(actionId: string, completed: boolean) {
    if (!data) return;
    const previous = data;
    setData({
      ...data,
      actionItems: data.actionItems.map((action) =>
        action._id === actionId ? { ...action, completed } : action,
      ),
    });
    if (!(await save('patch', '/actions/' + actionId, { completed }))) setData(previous);
  }
  async function remove() {
    setBusy(true);
    setSaveError('');
    try {
      await mutate('delete', '/incidents/' + id);
      navigate('/incidents');
    } catch (error) {
      setSaveError(errorMessage(error));
      setBusy(false);
    }
  }
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  if (!data) return null;
  const minutes =
    ((data.resolvedAt ? new Date(data.resolvedAt).getTime() : Date.now()) -
      new Date(data.startedAt).getTime()) /
    60000;
  async function submitTimeline(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      values = Object.fromEntries(new FormData(form));
    if (
      await save('post', '/timeline', {
        ...values,
        timestamp: new Date(String(values.timestamp)).toISOString(),
      })
    )
      form.reset();
  }
  async function submitAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await save('post', '/actions', Object.fromEntries(new FormData(form)))) form.reset();
  }
  async function submitAnalysis(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await save('put', '/root-cause', Object.fromEntries(new FormData(event.currentTarget)));
  }
  return (
    <>
      <Link className="back-link" to="/incidents">
        <ArrowLeft size={16} />
        All incidents
      </Link>
      <div className="detail-heading">
        <div className="detail-overline">
          <span className="incident-code">{incidentCode(data._id)}</span>
          <Badge value={data.severity} />
          <Badge value={data.status} />
        </div>
        <h1>{data.title}</h1>
        <div className="detail-toolbar">
          <span>
            <Server size={15} />
            {data.service}
          </span>
          <span>
            <Clock3 size={15} />
            {duration(minutes)} {data.resolvedAt ? 'to resolution' : 'elapsed'}
          </span>
          <div className="spacer" />
          <Link className="button secondary small" to={'/incidents/' + id + '/edit'}>
            <Pencil size={14} />
            Edit
          </Link>
          <Link className="button secondary small" to={'/incidents/' + id + '/postmortem'}>
            <FileText size={15} />
            Postmortem
          </Link>
        </div>
      </div>
      <InlineError message={saveError} />
      {notice && (
        <div className="success-message" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
      <div className="detail-grid">
        <div>
          <Card title="Incident summary">
            <p className="description-text">{data.description}</p>
          </Card>
          <Card className="investigation-card">
            <div className="tabs" role="tablist" aria-label="Incident sections">
              {[
                ['timeline', 'Timeline', data.timeline.length],
                ['analysis', 'Root cause analysis', null],
                ['actions', 'Action items', data.actionItems.length],
              ].map(([key, label, count]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  className={tab === key ? 'selected' : ''}
                  onClick={() => {
                    setTab(String(key));
                    setNotice('');
                  }}
                >
                  {label}
                  {count !== null && <span>{count}</span>}
                </button>
              ))}
            </div>
            <div className="tab-content" role="tabpanel">
              {tab === 'timeline' && (
                <>
                  <div className="section-intro">
                    <h2>The investigation, step by step</h2>
                    <p>Keep a chronological record of observations and decisions.</p>
                  </div>
                  <ol className="timeline">
                    {data.timeline.map((entry) => (
                      <li key={entry._id}>
                        <span className="timeline-dot" />
                        <time>{dateTime(entry.timestamp)}</time>
                        <p>{entry.message}</p>
                        <small>{user?.name}</small>
                      </li>
                    ))}
                  </ol>
                  <form className="entry-form" onSubmit={submitTimeline}>
                    <label>
                      Add a timeline entry
                      <textarea
                        name="message"
                        rows={3}
                        required
                        maxLength={2000}
                        placeholder="What happened? What did you learn?"
                      />
                    </label>
                    <div className="entry-footer">
                      <label>
                        Event time
                        <input
                          type="datetime-local"
                          name="timestamp"
                          required
                          defaultValue={localInput()}
                          min={localInput(data.startedAt)}
                          max={localInput()}
                        />
                      </label>
                      <button className="button primary small" disabled={busy}>
                        <Plus size={16} />
                        {busy ? 'Adding…' : 'Add entry'}
                      </button>
                    </div>
                  </form>
                </>
              )}
              {tab === 'analysis' && (
                <>
                  <div className="section-intro">
                    <h2>Understand the failure</h2>
                    <p>Focus on systems and contributing factors, not blame.</p>
                  </div>
                  <form className="analysis-form" onSubmit={submitAnalysis}>
                    <label>
                      Root cause
                      <textarea
                        name="rootCause"
                        rows={4}
                        maxLength={10000}
                        defaultValue={data.rootCause}
                        placeholder="What conditions led to the incident?"
                      />
                    </label>
                    <label>
                      Customer & service impact
                      <textarea
                        name="impact"
                        rows={3}
                        maxLength={10000}
                        defaultValue={data.impact}
                        placeholder="Who was affected, and how?"
                      />
                    </label>
                    <label>
                      Resolution details
                      <textarea
                        name="resolution"
                        rows={4}
                        maxLength={10000}
                        defaultValue={data.resolution}
                        placeholder="What restored the service?"
                      />
                    </label>
                    <button className="button primary" disabled={busy}>
                      {busy ? 'Saving…' : 'Save analysis'}
                    </button>
                  </form>
                </>
              )}
              {tab === 'actions' && (
                <>
                  <div className="section-intro">
                    <h2>Prevent the next incident</h2>
                    <p>
                      {data.actionItems.filter((item) => item.completed).length} of{' '}
                      {data.actionItems.length} actions completed
                    </p>
                  </div>
                  {data.actionItems.length ? (
                    <div className="action-list">
                      {data.actionItems.map((action) => (
                        <label
                          className={'action-row ' + (action.completed ? 'completed' : '')}
                          key={action._id}
                        >
                          <input
                            type="checkbox"
                            checked={action.completed}
                            disabled={busy}
                            onChange={(event) =>
                              void toggleAction(action._id, event.target.checked)
                            }
                          />
                          <span>
                            <strong>{action.task}</strong>
                            <small>
                              <UserRound size={12} />
                              {action.owner}
                            </small>
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <Empty
                      title="A chance to make things better"
                      description="Add a concrete follow-up and give it an owner."
                    />
                  )}
                  <form className="entry-form" onSubmit={submitAction}>
                    <label>
                      Action item
                      <input
                        name="task"
                        required
                        maxLength={500}
                        placeholder="e.g. Add connection pool saturation alerts"
                      />
                    </label>
                    <div className="entry-footer">
                      <label>
                        Owner
                        <input name="owner" required maxLength={80} placeholder="Name or team" />
                      </label>
                      <button className="button primary small" disabled={busy}>
                        <Plus size={16} />
                        {busy ? 'Adding…' : 'Add action'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </Card>
        </div>
        <aside className="detail-aside">
          <Card title="Response status">
            <div className="status-panel">
              <Badge value={data.status} />
              <p>
                {data.status === 'Resolved'
                  ? 'Service restored. Capture the learning while it’s fresh.'
                  : 'Keep the status current as the response progresses.'}
              </p>
              {data.status === 'Open' && (
                <button
                  className="button primary full-width"
                  disabled={busy}
                  onClick={() => void save('put', '', { status: 'Investigating' })}
                >
                  <Radio size={16} />
                  Start investigating
                </button>
              )}
              {data.status !== 'Resolved' ? (
                <button
                  className="button secondary full-width"
                  disabled={busy}
                  onClick={() =>
                    void save('put', '', {
                      status: 'Resolved',
                      resolvedAt: new Date().toISOString(),
                    })
                  }
                >
                  <Check size={16} />
                  Resolve incident
                </button>
              ) : (
                <button
                  className="button secondary full-width"
                  disabled={busy}
                  onClick={() => void save('put', '', { status: 'Open', resolvedAt: null })}
                >
                  Reopen incident
                </button>
              )}
            </div>
          </Card>
          <Card title="At a glance">
            <dl className="metadata">
              <dt>
                <Server size={14} />
                Affected service
              </dt>
              <dd>{data.service}</dd>
              <dt>
                <CalendarDays size={14} />
                Started
              </dt>
              <dd>{dateTime(data.startedAt)}</dd>
              <dt>
                <Check size={14} />
                Resolved
              </dt>
              <dd>{data.resolvedAt ? dateTime(data.resolvedAt) : 'Not yet resolved'}</dd>
              <dt>
                <UserRound size={14} />
                Documented by
              </dt>
              <dd>{user?.name}</dd>
            </dl>
          </Card>
          <div className="aside-note">
            <FileText size={21} />
            <h3>The details become the story.</h3>
            <p>Your timeline, analysis, and actions come together in a shareable postmortem.</p>
            <Link to={'/incidents/' + id + '/postmortem'}>Preview postmortem →</Link>
          </div>
          <button
            className="delete-link"
            onClick={() => {
              setDeleting(true);
              setSaveError('');
            }}
          >
            <Trash2 size={14} />
            Delete incident
          </button>
        </aside>
      </div>
      {deleting && (
        <Modal title="Delete this incident?" onClose={() => !busy && setDeleting(false)}>
          <p>
            This permanently removes the incident, its timeline, and its action items. This cannot
            be undone.
          </p>
          <InlineError message={saveError} />
          <div className="form-actions">
            <button className="button secondary" disabled={busy} onClick={() => setDeleting(false)}>
              Keep incident
            </button>
            <button className="button danger" disabled={busy} onClick={() => void remove()}>
              {busy ? 'Deleting…' : 'Delete permanently'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
