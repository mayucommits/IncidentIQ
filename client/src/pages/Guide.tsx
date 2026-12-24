import { Link } from 'react-router-dom';
import { Radio, Clock3, FileText, ListChecks } from 'lucide-react';
import { Card, PageHeading } from '../components/ui';

export function Guide() {
  return (
    <>
      <PageHeading
        eyebrow="A BETTER RESPONSE, EVERY TIME"
        title="Your workspace guide"
        description="A simple workflow for turning operational failures into useful learning."
      />
      <div className="guide-grid">
        {[
          {
            icon: Radio,
            title: '1. Document the incident',
            text: 'Record the affected service, severity, symptoms, and start time. Choose Open when you first acknowledge an issue, then move to Investigating as you begin the response.',
            to: '/incidents/new',
            link: 'Create an incident',
          },
          {
            icon: Clock3,
            title: '2. Keep a clear timeline',
            text: 'Add observations, decisions, and recovery steps with their actual timestamps. Dates in the interface use your local timezone; exported reports use UTC.',
            to: '/incidents',
            link: 'Open your incidents',
          },
          {
            icon: FileText,
            title: '3. Understand and resolve',
            text: 'Record the root cause, impact, and resolution. Mark the incident resolved once service recovers. A postmortem is generated from this information, ready to copy or download.',
            to: '/postmortems',
            link: 'View postmortems',
          },
          {
            icon: ListChecks,
            title: '4. Follow through',
            text: 'Create specific preventive actions with a named owner or team. Mark them complete when the improvement is in place. Ownership is descriptive; incidents remain private to their creator.',
            to: '/actions',
            link: 'Review actions',
          },
        ].map((item) => (
          <Card key={item.title}>
            <div className="guide-card">
              <item.icon size={24} />
              <h2>{item.title}</h2>
              <p>{item.text}</p>
              <Link className="text-link" to={item.to}>
                {item.link} →
              </Link>
            </div>
          </Card>
        ))}
      </div>
      <Card title="Reading your dashboard">
        <div className="guide-card">
          <p>
            <strong>Mean time to resolution (MTTR)</strong> averages the duration of resolved
            incidents with valid start and resolution times. An unresolved incident does not
            contribute. A dash means there are no valid resolved samples yet.
          </p>
          <p>
            <strong>Privacy:</strong> your incidents, reports, and action items are visible only to
            your account. Logging out clears the browser’s session token. Expired sessions require
            you to sign in again.
          </p>
        </div>
      </Card>
    </>
  );
}
