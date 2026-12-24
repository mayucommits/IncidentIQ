import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Info, Save } from 'lucide-react';
import { Card, ErrorState, InlineError, Loading, PageHeading } from '../components/ui';
import { useResource } from '../hooks/useResource';
import { mutate, errorMessage } from '../services/api';
import { localInput } from '../utils/format';
import type { Incident } from '../types';

export function IncidentForm() {
  const { id } = useParams(),
    navigate = useNavigate();
  const { data, loading, error, reload } = useResource<Incident>(id ? '/incidents/' + id : null);
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  return (
    <>
      <Link className="back-link" to={id ? '/incidents/' + id : '/incidents'}>
        <ArrowLeft size={16} />
        Back to {id ? 'incident' : 'incidents'}
      </Link>
      <PageHeading
        eyebrow="CAPTURE THE CONTEXT"
        title={id ? 'Edit incident' : 'Document a new incident'}
        description="Start with what you know. You can add more detail as the investigation unfolds."
      />
      <IncidentFields
        key={data?._id || 'new'}
        incident={data || undefined}
        onSaved={(incident) => navigate('/incidents/' + incident._id)}
      />
    </>
  );
}
function IncidentFields({
  incident,
  onSaved,
}: {
  incident?: Incident;
  onSaved: (incident: Incident) => void;
}) {
  const [status, setStatus] = useState(incident?.status || 'Open'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const saved = await mutate<Incident>(
        incident ? 'put' : 'post',
        '/incidents' + (incident ? '/' + incident._id : ''),
        {
          ...fields,
          startedAt: new Date(String(fields.startedAt)).toISOString(),
          resolvedAt:
            status === 'Resolved' ? new Date(String(fields.resolvedAt)).toISOString() : null,
        },
      );
      onSaved(saved);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form-layout">
      <Card title="Incident details" description="All fields are required unless marked optional.">
        <form className="padded-form" onSubmit={submit}>
          <InlineError message={error} />
          <label>
            Incident title
            <input
              name="title"
              placeholder="e.g. Elevated error rates on the payment API"
              required
              minLength={3}
              maxLength={160}
              defaultValue={incident?.title}
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              placeholder="What happened? What are you observing?"
              rows={5}
              required
              maxLength={10000}
              defaultValue={incident?.description}
            />
          </label>
          <div className="form-row">
            <label>
              Affected service
              <input
                name="service"
                required
                maxLength={80}
                placeholder="e.g. Payment API"
                defaultValue={incident?.service}
              />
            </label>
            <label>
              Severity
              <select
                name="severity"
                aria-label="Severity"
                defaultValue={incident?.severity || 'SEV2'}
              >
                <option value="SEV1">SEV1 — Critical</option>
                <option value="SEV2">SEV2 — Major</option>
                <option value="SEV3">SEV3 — Minor</option>
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              Status
              <select
                name="status"
                value={status}
                onChange={(event) => setStatus(event.target.value as Incident['status'])}
              >
                {['Open', 'Investigating', 'Resolved'].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Started at
              <input
                name="startedAt"
                type="datetime-local"
                required
                max={localInput()}
                defaultValue={localInput(incident?.startedAt)}
              />
              <small>Shown in your local timezone.</small>
            </label>
          </div>
          {status === 'Resolved' && (
            <label>
              Resolved at
              <input
                name="resolvedAt"
                type="datetime-local"
                required
                max={localInput()}
                defaultValue={localInput(incident?.resolvedAt || undefined)}
              />
            </label>
          )}
          <div className="form-actions">
            <Link
              className="button secondary"
              to={incident ? '/incidents/' + incident._id : '/incidents'}
            >
              Cancel
            </Link>
            <button className="button primary" disabled={busy}>
              <Save size={16} />
              {busy ? 'Saving…' : incident ? 'Save changes' : 'Create incident'}
            </button>
          </div>
        </form>
      </Card>
      <aside className="form-guidance">
        <Info size={22} />
        <h3>A useful incident starts with clarity.</h3>
        <p>
          Describe the symptoms and affected service. Save root cause analysis for after the
          investigation.
        </p>
        <h4>Choose a severity</h4>
        <div>
          <strong>SEV1 · Critical</strong>
          <p>Major service outage or widespread customer impact.</p>
        </div>
        <div>
          <strong>SEV2 · Major</strong>
          <p>Significant degradation with a limited workaround.</p>
        </div>
        <div>
          <strong>SEV3 · Minor</strong>
          <p>Limited impact or a non-critical service disruption.</p>
        </div>
      </aside>
    </div>
  );
}
