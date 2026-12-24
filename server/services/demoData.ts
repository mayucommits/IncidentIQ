import { Incident } from '../models/Incident';

export async function seedDemoIncidents(userId: string) {
  const examples = [
    ['Elevated error rates on payment gateway', 'Payment API', 'SEV1', 'Investigating', 0, 42],
    ['Delayed order confirmation emails', 'Notifications', 'SEV3', 'Open', 0, 120],
    ['Database connection pool exhaustion', 'PostgreSQL', 'SEV1', 'Resolved', 1, 48],
    ['Intermittent authentication failures', 'Auth Service', 'SEV2', 'Resolved', 2, 32],
    ['Search indexing falling behind', 'Search API', 'SEV3', 'Resolved', 4, 76],
    ['Checkout latency above threshold', 'Payment API', 'SEV2', 'Resolved', 5, 24],
    ['CDN cache invalidation delay', 'Web Frontend', 'SEV3', 'Resolved', 7, 18],
    ['API gateway upstream timeouts', 'API Gateway', 'SEV1', 'Resolved', 9, 54],
    ['Webhook delivery retries increasing', 'Notifications', 'SEV2', 'Resolved', 12, 40],
    ['Read replica replication lag', 'PostgreSQL', 'SEV2', 'Resolved', 17, 65],
    ['Login sessions expiring early', 'Auth Service', 'SEV3', 'Resolved', 21, 22],
    ['Payment provider response degradation', 'Payment API', 'SEV2', 'Resolved', 25, 37],
  ] as const;
  return Incident.create(
    examples.map(([title, service, severity, status, days, minutes]) => {
      const startedAt = new Date(Date.now() - days * 86400000 - (minutes + 10) * 60000);
      const resolvedAt =
        status === 'Resolved' ? new Date(startedAt.getTime() + minutes * 60000) : null;
      return {
        title,
        service,
        severity,
        status,
        startedAt,
        resolvedAt,
        createdBy: userId,
        description:
          'Monitoring detected an increase in failures affecting ' +
          service +
          '. Investigation is focused on recent configuration changes and downstream dependencies. This is fictional demonstration data.',
        impact: 'A subset of customer requests experienced increased latency or required a retry.',
        rootCause:
          status === 'Resolved'
            ? 'A configuration change reduced available capacity during peak traffic. Existing alerts did not provide enough warning before saturation.'
            : '',
        resolution:
          status === 'Resolved'
            ? 'Rolled back the configuration change, restored capacity, and verified error rates returned to baseline.'
            : '',
        timeline: [
          {
            message: 'Monitoring alert triggered; incident acknowledged.',
            timestamp: startedAt,
            createdBy: userId,
          },
          {
            message: 'Reviewed service metrics and recent deployments.',
            timestamp: new Date(startedAt.getTime() + 5 * 60000),
            createdBy: userId,
          },
          ...(resolvedAt
            ? [
                {
                  message: 'Service recovered. Error rates returned to baseline.',
                  timestamp: resolvedAt,
                  createdBy: userId,
                },
              ]
            : []),
        ],
        actionItems: [
          {
            task: 'Add capacity saturation alerts',
            owner: 'Platform engineering',
            completed: days > 10,
          },
          {
            task: 'Update the service recovery runbook',
            owner: 'Service owner',
            completed: days > 15,
          },
        ],
      };
    }),
  );
}
