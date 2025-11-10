const { Sequelize } = require('sequelize');
require('dotenv').config();

// Prefer DATABASE_URL if provided (e.g., Neon). Fall back to DB_* env vars for local/postgres service.
const connectionString = process.env.DATABASE_URL;

let sequelize;
if (connectionString) {
  // When using a managed DB like Neon we need SSL and conservative pooling
  sequelize = new Sequelize(connectionString, {
    dialect: 'postgres',
    protocol: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: parseInt(process.env.DB_POOL_MAX || '5', 10),
      min: parseInt(process.env.DB_POOL_MIN || '0', 10),
      acquire: 30000,
      idle: 10000
    },
    dialectOptions: {
      // Neon and many hosted Postgres providers require SSL
      ssl: process.env.PGSSLMODE === 'disable' ? false : { require: true, rejectUnauthorized: false }
    }
  });
} else {
  sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      }
    }
  );
}

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL connected successfully');
    
    // Sync models - use alter in production to update schema without dropping data
    // Set SYNC_DB=false to disable syncing (use migrations instead)
    if (process.env.SYNC_DB !== 'false') {
      const syncOptions = process.env.NODE_ENV === 'production' 
        ? { alter: true } // In production, alter existing tables
        : { alter: true }; // In development, also use alter for safety
      
      console.log('Syncing database models...');
      await sequelize.sync(syncOptions);
      console.log('Database models synced successfully');
    } else {
      console.log('Database sync disabled (SYNC_DB=false)');
    }
  } catch (error) {
    console.error('Unable to connect to database:', error);
    throw error; // Throw instead of exit so retry logic can work
  }
};

module.exports = connectDB;
module.exports.sequelize = sequelize;

