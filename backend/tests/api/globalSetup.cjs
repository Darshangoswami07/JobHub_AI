/** One in-memory MongoDB for the whole Jest API run (single worker). */
module.exports = async () => {
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_TEST_URI = mongod.getUri();
  process.env.JWT_SECRET = "jest-api-test-secret";
  process.__JEST_MONGOD__ = mongod;
};
