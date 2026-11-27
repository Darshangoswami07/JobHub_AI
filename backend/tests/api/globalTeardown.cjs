module.exports = async () => {
  if (process.__JEST_MONGOD__) await process.__JEST_MONGOD__.stop();
};
