// Warm the binary cache before timed tests. Never connects to the user's database.
const { MongoMemoryServer } = require('mongodb-memory-server');
module.exports = async () => {
  const database = await MongoMemoryServer.create();
  await database.stop();
};
