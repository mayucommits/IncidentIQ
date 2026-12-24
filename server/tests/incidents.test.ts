import request from 'supertest';
import mongoose from 'mongoose';
import { randomBytes } from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { User } from '../models/User';
import { Incident } from '../models/Incident';

let database: MongoMemoryServer;
let app: ReturnType<typeof createApp>;
let token: string, otherToken: string, ownerId: string;
const startedAt = new Date(Date.now() - 3600000).toISOString();
const input = {
  title: 'Payment API unavailable',
  service: 'Payment API',
  severity: 'SEV1',
  description: 'Requests are failing.',
  startedAt,
};
beforeAll(async () => {
  database = await MongoMemoryServer.create();
  await connectDatabase(database.getUri('incidentiq_incidents_test'));
  await Promise.all([User.init(), Incident.init()]);
  app = createApp({
    nodeEnv: 'test',
    port: 5000,
    mongoUri: '',
    jwtSecret: randomBytes(48).toString('hex'),
    jwtExpiresInSeconds: 900,
    corsOrigins: ['http://localhost:5173'],
  });
  const one = await request(app)
    .post('/api/auth/register')
    .send({ name: 'First User', email: 'one@example.com', password: 'Correct horse battery!' })
    .expect(201);
  const two = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Second User', email: 'two@example.com', password: 'Correct horse battery!' })
    .expect(201);
  token = one.body.data.accessToken;
  otherToken = two.body.data.accessToken;
  ownerId = one.body.data.user.id;
});
beforeEach(async () => {
  await Incident.deleteMany({});
});
afterAll(async () => {
  await mongoose.disconnect();
  if (database) await database.stop();
});
const auth = () => ({ Authorization: 'Bearer ' + token });
const other = () => ({ Authorization: 'Bearer ' + otherToken });
async function create(extra = {}) {
  return (
    await request(app)
      .post('/api/incidents')
      .set(auth())
      .send({ ...input, ...extra })
      .expect(201)
  ).body.data;
}

test('complete lifecycle: create, investigate, timeline, analysis, actions, resolve, report, reopen, delete', async () => {
  const incident = await create({ createdBy: new mongoose.Types.ObjectId().toString() });
  expect(incident.createdBy).toBe(ownerId);
  await request(app)
    .put('/api/incidents/' + incident._id)
    .set(auth())
    .send({ status: 'Investigating' })
    .expect(200);
  await request(app)
    .post('/api/incidents/' + incident._id + '/timeline')
    .set(auth())
    .send({ message: 'Rollback initiated', timestamp: new Date().toISOString() })
    .expect(201);
  await request(app)
    .put('/api/incidents/' + incident._id + '/root-cause')
    .set(auth())
    .send({
      rootCause: 'Connection exhaustion',
      impact: 'Checkout requests failed',
      resolution: 'Restored connection capacity',
    })
    .expect(200);
  const action = await request(app)
    .post('/api/incidents/' + incident._id + '/actions')
    .set(auth())
    .send({ task: 'Add alerts', owner: 'Mayur' })
    .expect(201);
  const actionId = action.body.data.actionItems[0]._id;
  await request(app)
    .patch('/api/incidents/' + incident._id + '/actions/' + actionId)
    .set(auth())
    .send({ completed: true })
    .expect(200);
  await request(app)
    .put('/api/incidents/' + incident._id)
    .set(auth())
    .send({ status: 'Resolved', resolvedAt: new Date().toISOString() })
    .expect(200);
  const report = await request(app)
    .get('/api/incidents/' + incident._id + '/postmortem')
    .set(auth())
    .expect(200);
  expect(report.body.data.markdown).toContain('- [x] Add alerts');
  expect(report.body.data.markdown).toContain('Connection exhaustion');
  expect(report.body.data.markdown).toContain('Rollback initiated');
  const reopened = await request(app)
    .put('/api/incidents/' + incident._id)
    .set(auth())
    .send({ status: 'Open' })
    .expect(200);
  expect(reopened.body.data.resolvedAt).toBeNull();
  await request(app)
    .delete('/api/incidents/' + incident._id)
    .set(auth())
    .expect(204);
  await request(app)
    .get('/api/incidents/' + incident._id)
    .set(auth())
    .expect(404);
});

test.each([
  'get',
  'put',
  'delete',
  'timeline',
  'root-cause',
  'actions',
  'action-update',
  'postmortem',
])('isolates other users from %s', async (operation) => {
  const incident = await create();
  const url = '/api/incidents/' + incident._id;
  if (operation === 'get') await request(app).get(url).set(other()).expect(404);
  if (operation === 'put')
    await request(app).put(url).set(other()).send({ title: 'Unauthorized edit' }).expect(404);
  if (operation === 'delete') await request(app).delete(url).set(other()).expect(404);
  if (operation === 'timeline')
    await request(app)
      .post(url + '/timeline')
      .set(other())
      .send({ message: 'No access', timestamp: new Date().toISOString() })
      .expect(404);
  if (operation === 'root-cause')
    await request(app)
      .put(url + '/root-cause')
      .set(other())
      .send({ rootCause: '', impact: '', resolution: '' })
      .expect(404);
  if (operation === 'actions')
    await request(app)
      .post(url + '/actions')
      .set(other())
      .send({ task: 'No access', owner: 'Other' })
      .expect(404);
  if (operation === 'action-update')
    await request(app)
      .patch(url + '/actions/' + new mongoose.Types.ObjectId())
      .set(other())
      .send({ completed: true })
      .expect(404);
  if (operation === 'postmortem')
    await request(app)
      .get(url + '/postmortem')
      .set(other())
      .expect(404);
  expect(await Incident.countDocuments()).toBe(1);
});

test('list, service filters, and analytics do not expose another user', async () => {
  await create();
  const list = await request(app).get('/api/incidents').set(other()).expect(200);
  expect(list.body.data.items).toEqual([]);
  expect(list.body.data.services).toEqual([]);
  const stats = await request(app).get('/api/dashboard/stats').set(other()).expect(200);
  expect(stats.body.data.total).toBe(0);
  expect(stats.body.data.mttrMinutes).toBeNull();
});
test('supports literal search, combined filters, and pagination', async () => {
  await create();
  await create({ title: 'Search [cache] lag', service: 'Search', severity: 'SEV3' });
  const literal = await request(app).get('/api/incidents?q=%5Bcache%5D').set(auth()).expect(200);
  expect(literal.body.data.total).toBe(1);
  const filtered = await request(app)
    .get('/api/incidents?severity=SEV1&status=Open&service=Payment%20API')
    .set(auth())
    .expect(200);
  expect(filtered.body.data.total).toBe(1);
  const page = await request(app).get('/api/incidents?limit=1&page=2').set(auth()).expect(200);
  expect(page.body.data.items).toHaveLength(1);
  expect(page.body.data.pages).toBe(2);
});
test.each([
  { severity: 'SEV9' },
  { status: 'Broken' },
  { title: '' },
  { startedAt: 'bad' },
  { startedAt: new Date(Date.now() + 86400000).toISOString() },
  { status: 'Resolved' },
  { status: 'Resolved', resolvedAt: new Date(Date.now() - 7200000).toISOString() },
  { resolvedAt: new Date().toISOString() },
])('rejects invalid lifecycle data: %j', async (extra) => {
  await request(app)
    .post('/api/incidents')
    .set(auth())
    .send({ ...input, ...extra })
    .expect(422);
});
test('validates identifiers, pagination, action booleans, and timeline chronology', async () => {
  await request(app).get('/api/incidents/bad-id').set(auth()).expect(422);
  await request(app).get('/api/incidents?limit=101').set(auth()).expect(422);
  await request(app).get('/api/incidents?q[x]=value').set(auth()).expect(422);
  const incident = await create();
  await request(app)
    .post('/api/incidents/' + incident._id + '/timeline')
    .set(auth())
    .send({ message: 'Too early', timestamp: '2020-01-01T00:00:00.000Z' })
    .expect(422);
  await request(app)
    .patch('/api/incidents/' + incident._id + '/actions/' + new mongoose.Types.ObjectId())
    .set(auth())
    .send({ completed: 'false' })
    .expect(422);
});
test('MTTR uses valid resolved incidents only and counts outstanding actions', async () => {
  await create({
    status: 'Resolved',
    resolvedAt: new Date(new Date(startedAt).getTime() + 30 * 60000).toISOString(),
  });
  await create({
    status: 'Resolved',
    resolvedAt: new Date(new Date(startedAt).getTime() + 50 * 60000).toISOString(),
  });
  await create();
  // Simulate legacy bad data to verify aggregation excludes it.
  await Incident.collection.insertOne({
    ...input,
    createdBy: new mongoose.Types.ObjectId(ownerId),
    status: 'Resolved',
    startedAt: new Date(startedAt),
    resolvedAt: null,
  });
  const stats = await request(app).get('/api/dashboard/stats').set(auth()).expect(200);
  expect(stats.body.data.mttrMinutes).toBe(40);
  expect(stats.body.data.mttrSamples).toBe(2);
  expect(stats.body.data.total).toBe(4);
});
test('requires authentication on incident and dashboard endpoints', async () => {
  await request(app).get('/api/incidents').expect(401);
  await request(app).post('/api/incidents').send(input).expect(401);
  await request(app).get('/api/dashboard/stats').expect(401);
  await request(app).get('/api/actions').expect(401);
});
test('enforces embedded array bounds and detects concurrent edits', async () => {
  const data = await create();
  const doc = await Incident.findById(data._id);
  doc!.actionItems = Array.from({ length: 100 }, () => ({
    _id: new mongoose.Types.ObjectId(),
    task: 'Task',
    owner: 'Owner',
    completed: false,
    createdAt: new Date(),
  }));
  await doc!.save();
  await request(app)
    .post('/api/incidents/' + data._id + '/actions')
    .set(auth())
    .send({ task: 'Overflow', owner: 'Owner' })
    .expect(422);
  const one = await Incident.findById(data._id),
    two = await Incident.findById(data._id);
  one!.title = 'First update';
  await one!.save();
  two!.title = 'Conflicting update';
  await expect(two!.save()).rejects.toBeInstanceOf(mongoose.Error.VersionError);
});

test('global action listing paginates, filters, and remains private', async () => {
  const incident = await create();
  const actions = Array.from({ length: 21 }, (_, index) => ({
    _id: new mongoose.Types.ObjectId(),
    task: 'Follow-up ' + index,
    owner: 'Engineer',
    completed: false,
    createdAt: new Date(),
  }));
  await Incident.updateOne({ _id: incident._id }, { $set: { actionItems: actions } });
  const second = await request(app).get('/api/actions?view=open&page=2').set(auth()).expect(200);
  expect(second.body.data.items).toHaveLength(1);
  expect(second.body.data.total).toBe(21);
  await request(app)
    .patch('/api/incidents/' + incident._id + '/actions/' + actions[0]._id)
    .set(auth())
    .send({ completed: true })
    .expect(200);
  const completed = await request(app).get('/api/actions?view=completed').set(auth()).expect(200);
  expect(completed.body.data.total).toBe(1);
  expect(completed.body.data.items[0].incidentId).toBe(incident._id);
  const privateList = await request(app).get('/api/actions?view=all').set(other()).expect(200);
  expect(privateList.body.data.total).toBe(0);
  const stats = await request(app).get('/api/dashboard/stats').set(auth()).expect(200);
  expect(stats.body.data.pendingActions).toBe(20);
  await request(app).get('/api/actions?view=invalid').set(auth()).expect(422);
});

test('timeline insertion is chronological and bounded', async () => {
  const incident = await create();
  const base = new Date(startedAt).getTime();
  await request(app)
    .post('/api/incidents/' + incident._id + '/timeline')
    .set(auth())
    .send({ message: 'Later observation', timestamp: new Date(base + 1200000).toISOString() })
    .expect(201);
  const result = await request(app)
    .post('/api/incidents/' + incident._id + '/timeline')
    .set(auth())
    .send({ message: 'Earlier observation', timestamp: new Date(base + 600000).toISOString() })
    .expect(201);
  expect(result.body.data.timeline.map((entry: { message: string }) => entry.message)).toEqual([
    'Incident documented',
    'Earlier observation',
    'Later observation',
  ]);
  const entries = Array.from({ length: 200 }, () => ({
    _id: new mongoose.Types.ObjectId(),
    message: 'Observation',
    timestamp: new Date(startedAt),
    createdBy: new mongoose.Types.ObjectId(ownerId),
  }));
  await Incident.updateOne({ _id: incident._id }, { $set: { timeline: entries } });
  await request(app)
    .post('/api/incidents/' + incident._id + '/timeline')
    .set(auth())
    .send({ message: 'Overflow', timestamp: new Date().toISOString() })
    .expect(422);
});
