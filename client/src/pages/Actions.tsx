import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, UserRound, ArrowUpRight } from 'lucide-react';
import { useResource } from '../hooks/useResource';
import { mutate, errorMessage } from '../services/api';
import { Card, Empty, ErrorState, InlineError, Loading, PageHeading } from '../components/ui';
import type { ActionList } from '../types';

export function Actions() {
  const [view, setView] = useState('open'),
    [page, setPage] = useState(1),
    [busy, setBusy] = useState(''),
    [saveError, setSaveError] = useState('');
  const { data, loading, error, reload, setData } = useResource<ActionList>(
    '/actions?view=' + view + '&page=' + page,
  );
  async function toggle(incidentId: string, actionId: string, completed: boolean) {
    const previous = data;
    if (data)
      setData({
        ...data,
        items: data.items.map((item) =>
          item.action._id === actionId ? { ...item, action: { ...item.action, completed } } : item,
        ),
      });
    setBusy(actionId);
    setSaveError('');
    try {
      await mutate('patch', '/incidents/' + incidentId + '/actions/' + actionId, { completed });
      reload();
    } catch (error) {
      setData(previous);
      setSaveError(errorMessage(error));
    } finally {
      setBusy('');
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="FOLLOW THROUGH"
        title="Action items"
        description="Small, deliberate improvements. A more resilient system."
      />
      <InlineError message={saveError} />
      <Card>
        <div className="tabs">
          {[
            ['open', 'To do'],
            ['completed', 'Completed'],
            ['all', 'All actions'],
          ].map(([value, label]) => (
            <button
              key={value}
              className={view === value ? 'selected' : ''}
              onClick={() => {
                setView(value);
                setPage(1);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={reload} />
        ) : (
          data && (
            <>
              {!data.items.length ? (
                <Empty
                  title={view === 'open' ? 'Nothing left on this list' : 'No action items here yet'}
                  description="Add follow-up actions from an incident to turn lessons into lasting improvements."
                >
                  <Link className="button secondary" to="/incidents">
                    Browse incidents
                  </Link>
                </Empty>
              ) : (
                <div className="global-actions">
                  {data.items.map(({ incidentId, title, action }) => (
                    <div
                      className={'global-action ' + (action.completed ? 'completed' : '')}
                      key={action._id}
                    >
                      <input
                        type="checkbox"
                        aria-label={'Complete ' + action.task}
                        checked={action.completed}
                        disabled={!!busy}
                        onChange={(event) =>
                          void toggle(incidentId, action._id, event.target.checked)
                        }
                      />
                      <div>
                        <strong>{action.task}</strong>
                        <Link to={'/incidents/' + incidentId}>
                          {title}
                          <ArrowUpRight size={12} />
                        </Link>
                      </div>
                      <span className="action-owner">
                        <UserRound size={14} />
                        {action.owner}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="pagination">
                <span>{data.total} actions</span>
                <div>
                  <button
                    className="icon-button"
                    aria-label="Previous page"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span>
                    Page {page} of {Math.max(1, data.pages)}
                  </span>
                  <button
                    className="icon-button"
                    aria-label="Next page"
                    disabled={page >= data.pages}
                    onClick={() => setPage(page + 1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )
        )}
      </Card>
    </>
  );
}
