import { Link } from 'react-router-dom';
import { Plus, ArrowUpRight, Radio, CheckCircle2, Clock3, Layers, ArrowRight } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useResource } from '../hooks/useResource';
import { useAuth } from '../context/AuthContext';
import { Card, Empty, ErrorState, Loading, PageHeading, TextLink } from '../components/ui';
import { IncidentTable } from '../components/IncidentTable';
import { duration } from '../utils/format';
import type { Stats } from '../types';

export function Dashboard() {
  const { user } = useAuth(),
    { data, loading, error, reload } = useResource<Stats>('/dashboard/stats');
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  if (!data) return null;
  const active = data.counts.Open + data.counts.Investigating;
  const trend = Array.from({ length: 30 }, (_, i) => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - 29 + i);
    const key = date.toISOString().slice(0, 10);
    return {
      date: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      count: data.trend.find((item) => item._id === key)?.count || 0,
    };
  });
  const metrics = [
    {
      title: 'Total incidents',
      value: data.total,
      hint: 'Across all services',
      icon: Layers,
      color: 'teal',
    },
    {
      title: 'Active incidents',
      value: active,
      hint: data.counts.Open + ' open · ' + data.counts.Investigating + ' investigating',
      icon: Radio,
      color: 'amber',
    },
    {
      title: 'Resolved incidents',
      value: data.counts.Resolved,
      hint: data.total
        ? Math.round((data.counts.Resolved / data.total) * 100) + '% of all incidents'
        : 'A fresh start for your workspace',
      icon: CheckCircle2,
      color: 'green',
    },
    {
      title: 'Mean time to resolve',
      value: duration(data.mttrMinutes),
      hint: 'Based on ' + data.mttrSamples + ' valid resolutions',
      icon: Clock3,
      color: 'violet',
    },
  ];
  const colors: Record<string, string> = { SEV1: '#df6b61', SEV2: '#e7b25d', SEV3: '#57a99b' };
  return (
    <>
      <PageHeading
        eyebrow={'WELCOME BACK, ' + user?.name.split(' ')[0].toUpperCase()}
        title="Your reliability overview"
        description="A clear picture of what happened—and what comes next."
      >
        <Link className="button primary" to="/incidents/new">
          <Plus size={17} />
          New incident
        </Link>
      </PageHeading>
      <div className="metrics-grid">
        {metrics.map((item) => (
          <div className="metric-card" key={item.title}>
            <div className="metric-top">
              <span>{item.title}</span>
              <span className={'metric-icon ' + item.color}>
                <item.icon size={18} />
              </span>
            </div>
            <strong>{item.value}</strong>
            <p>{item.hint}</p>
          </div>
        ))}
      </div>
      {active > 0 && (
        <div className="attention-banner">
          <span className="attention-icon">
            <Radio size={20} />
          </span>
          <div>
            <strong>
              {active} {active === 1 ? 'incident needs' : 'incidents need'} your attention
            </strong>
            <span>Keep the investigation moving. Every update adds context.</span>
          </div>
          <Link to="/incidents">
            View incidents
            <ArrowRight size={16} />
          </Link>
        </div>
      )}
      <div className="chart-grid">
        <Card
          title="Incident activity"
          description="New incidents over the last 30 days · UTC"
          action={
            <span className="chart-legend">
              <span />
              Incidents
            </span>
          }
        >
          <div className="activity-chart" aria-label="Incident count over the past 30 days">
            {data.total ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ left: -25, right: 14, top: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incident-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#15957e" stopOpacity={0.19} />
                      <stop offset="100%" stopColor="#15957e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e9edf0" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    minTickGap={35}
                    tick={{ fontSize: 11, fill: '#84909c' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#84909c' }}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, borderColor: '#e5e9ee', fontSize: 12 }}
                  />
                  <Area
                    isAnimationActive={false}
                    name="Incidents"
                    type="monotone"
                    dataKey="count"
                    stroke="#168d78"
                    strokeWidth={2.5}
                    fill="url(#incident-fill)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <Empty
                title="Your story starts here"
                description="Incident trends will appear as you document events."
              />
            )}
          </div>
        </Card>
        <Card title="Severity breakdown" description="All-time incident distribution">
          <div className="severity-chart">
            {data.total ? (
              <>
                <ResponsiveContainer width="100%" height={168}>
                  <PieChart>
                    <Pie
                      isAnimationActive={false}
                      data={data.severities}
                      dataKey="count"
                      nameKey="_id"
                      innerRadius={53}
                      outerRadius={72}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {data.severities.map((row) => (
                        <Cell key={row._id} fill={colors[row._id]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-label">
                  <strong>{data.total}</strong>
                  <span>incidents</span>
                </div>
              </>
            ) : (
              <div className="donut-empty">No incidents yet</div>
            )}
          </div>
          <div className="severity-legend">
            {(['SEV1', 'SEV2', 'SEV3'] as const).map((key, i) => (
              <div key={key}>
                <span style={{ background: colors[key] }} />
                <span>
                  {key} <small>{['Critical', 'Major', 'Minor'][i]}</small>
                </span>
                <strong>{data.severities.find((row) => row._id === key)?.count || 0}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card
        title="Recent incidents"
        description="The latest events in your workspace"
        action={<TextLink to="/incidents">View all incidents</TextLink>}
      >
        <IncidentTable items={data.recent} />
      </Card>
      <div className="bottom-grid">
        <Card title="Most affected services" description="Where incidents happen most often">
          {data.services.length ? (
            <div className="service-bars">
              {data.services.map((service) => (
                <div key={service._id}>
                  <div>
                    <span>{service._id}</span>
                    <strong>
                      {service.count}
                      <small> incidents</small>
                    </strong>
                  </div>
                  <div className="bar-track">
                    <span style={{ width: (service.count / data.services[0].count) * 100 + '%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No affected services"
              description="Your services will appear after the first incident."
            />
          )}
        </Card>
        <section className="learning-card">
          <span className="learning-icon">
            <CheckCircle2 size={24} />
          </span>
          <p className="eyebrow">CLOSE THE LOOP</p>
          <h2>
            Resolution is just{' '}
            <br />
            the beginning.
          </h2>
          <p>
            {data.pendingActions
              ? data.pendingActions +
                ' follow-up actions are waiting. Turn what you learned into a more resilient system.'
              : 'Capture the root cause and create a plan to prevent the next incident.'}
          </p>
          <Link to="/actions">
            Review action items
            <ArrowUpRight size={18} />
          </Link>
        </section>
      </div>
    </>
  );
}
