import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useResource } from '../hooks/useResource';
import { Card, ErrorState, Loading, PageHeading } from '../components/ui';
import { IncidentTable } from '../components/IncidentTable';
import type { IncidentList as ListData } from '../types';

export function IncidentList({ postmortems = false }: { postmortems?: boolean }) {
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams(params);
  if (postmortems) query.set('status', 'Resolved');
  const { data, loading, error, reload } = useResource<ListData>('/incidents?' + query.toString());
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }
  return (
    <>
      <PageHeading
        eyebrow={postmortems ? 'LEARN & IMPROVE' : 'RESPOND & RESOLVE'}
        title={postmortems ? 'Postmortems' : 'Incidents'}
        description={
          postmortems
            ? 'A lasting record of what happened, why, and what comes next.'
            : 'Track the details. Connect the dots. Keep your response moving.'
        }
      >
        {!postmortems && (
          <Link className="button primary" to="/incidents/new">
            <Plus size={17} />
            New incident
          </Link>
        )}
      </PageHeading>
      <Card>
        <div className="filters">
          <form
            className="search-field"
            key={params.get('q') || ''}
            onSubmit={(event) => {
              event.preventDefault();
              filter('q', String(new FormData(event.currentTarget).get('q') || ''));
            }}
          >
            <Search size={17} />
            <input
              name="q"
              aria-label="Search incidents"
              placeholder="Search by title or service…"
              maxLength={100}
              defaultValue={params.get('q') || ''}
            />
            <button className="search-submit" aria-label="Apply search">
              Search
            </button>
          </form>
          <SlidersHorizontal size={17} className="filter-icon" />
          {!postmortems && (
            <select
              aria-label="Filter by status"
              value={params.get('status') || ''}
              onChange={(event) => filter('status', event.target.value)}
            >
              <option value="">All statuses</option>
              {['Open', 'Investigating', 'Resolved'].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          )}
          <select
            aria-label="Filter by severity"
            value={params.get('severity') || ''}
            onChange={(event) => filter('severity', event.target.value)}
          >
            <option value="">All severities</option>
            {['SEV1', 'SEV2', 'SEV3'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <select
            aria-label="Filter by service"
            value={params.get('service') || ''}
            onChange={(event) => filter('service', event.target.value)}
          >
            <option value="">All services</option>
            {(data?.services || (params.get('service') ? [params.get('service')!] : [])).map(
              (value) => (
                <option key={value}>{value}</option>
              ),
            )}
          </select>
          {params.size > 0 && (
            <button
              className="icon-button"
              aria-label="Clear filters"
              title="Clear filters"
              onClick={() => setParams({})}
            >
              <X size={17} />
            </button>
          )}
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={reload} />
        ) : (
          data && (
            <>
              <IncidentTable items={data.items} postmortems={postmortems} />
              <div className="pagination">
                <span>
                  {data.total} {data.total === 1 ? 'incident' : 'incidents'}
                  {params.get('q') ? ' matching “' + params.get('q') + '”' : ''}
                </span>
                <div>
                  <button
                    className="icon-button"
                    aria-label="Previous page"
                    disabled={data.page <= 1}
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.set('page', String(data.page - 1));
                      setParams(next);
                    }}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span>
                    Page {data.page} of {Math.max(1, data.pages)}
                  </span>
                  <button
                    className="icon-button"
                    aria-label="Next page"
                    disabled={data.page >= data.pages}
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.set('page', String(data.page + 1));
                      setParams(next);
                    }}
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
