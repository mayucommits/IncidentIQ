import { Link } from 'react-router-dom';
import { ArrowUpRight, Server } from 'lucide-react';
import { Badge, Empty } from './ui';
import { dateTime, incidentCode, shortDate } from '../utils/format';
import type { Incident } from '../types';

export function IncidentTable({
  items,
  postmortems = false,
}: {
  items: Incident[];
  postmortems?: boolean;
}) {
  if (!items.length)
    return (
      <Empty
        title={postmortems ? 'No postmortems yet' : 'No incidents found'}
        description={
          postmortems
            ? 'Resolve an incident to review and share its postmortem.'
            : 'Create an incident, or adjust your filters to find what you need.'
        }
      />
    );
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Incident</th>
            <th>Service</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Started</th>
            <th>
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((incident) => (
            <tr key={incident._id}>
              <td>
                <Link
                  className="incident-link"
                  to={'/incidents/' + incident._id + (postmortems ? '/postmortem' : '')}
                >
                  <span className="incident-code">{incidentCode(incident._id)}</span>
                  <span>{incident.title}</span>
                </Link>
              </td>
              <td>
                <span className="service-name">
                  <Server size={14} />
                  {incident.service}
                </span>
              </td>
              <td>
                <Badge value={incident.severity} />
              </td>
              <td>
                <Badge value={incident.status} />
              </td>
              <td>
                <time title={dateTime(incident.startedAt)}>{shortDate(incident.startedAt)}</time>
              </td>
              <td>
                <Link
                  className="icon-button"
                  aria-label={'Open ' + incident.title}
                  to={'/incidents/' + incident._id + (postmortems ? '/postmortem' : '')}
                >
                  <ArrowUpRight size={18} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
