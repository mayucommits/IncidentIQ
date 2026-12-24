import { IncidentFields } from '../models/Incident';

const text = (value: string) => value.replace(/[\\\u0060*_[\]<>#|]/g, '\\$&');
export function generatePostmortem(incident: IncidentFields) {
  const duration = incident.resolvedAt
    ? Math.round((incident.resolvedAt.getTime() - incident.startedAt.getTime()) / 60000) +
      ' minutes'
    : 'Ongoing';
  return [
    '# ' + text(incident.title),
    '',
    '## Incident overview',
    '',
    '- Service: ' + text(incident.service),
    '- Severity: ' + incident.severity,
    '- Status: ' + incident.status,
    '- Started: ' + incident.startedAt.toISOString(),
    '- Resolved: ' + (incident.resolvedAt?.toISOString() || 'Not yet resolved'),
    '- Duration: ' + duration,
    '',
    '## Description',
    '',
    text(incident.description),
    '',
    '## Impact',
    '',
    text(incident.impact || 'Not documented yet.'),
    '',
    '## Timeline (UTC)',
    '',
    ...[...incident.timeline]
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
      .map(
        (entry) =>
          '- ' + entry.timestamp.toISOString() + ' — ' + text(entry.message).replace(/\n/g, '\n  '),
      ),
    '',
    '## Root cause',
    '',
    text(incident.rootCause || 'Not documented yet.'),
    '',
    '## Resolution',
    '',
    text(incident.resolution || 'Not documented yet.'),
    '',
    '## Action items',
    '',
    ...(incident.actionItems.length
      ? incident.actionItems.map(
          (action) =>
            '- [' +
            (action.completed ? 'x' : ' ') +
            '] ' +
            text(action.task).replace(/\n/g, ' ') +
            ' — Owner: ' +
            text(action.owner),
        )
      : ['No action items recorded.']),
    '',
  ].join('\n');
}
