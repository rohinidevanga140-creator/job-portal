const mysqlRepo = require('../repositories/mysqlRepo');
const localRepo = require('../repositories/localRepo');

const mode = (process.env.DB_MODE || 'mysql').toLowerCase();
const db = mode === 'local' ? localRepo : mysqlRepo;

module.exports = db;
