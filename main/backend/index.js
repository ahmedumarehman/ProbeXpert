// Compatibility polyfill: SlowBuffer was removed in Node.js v22+
// Required by jsonwebtoken's dependency chain (buffer-equal-constant-time)
const _buffer = require('buffer');
if (!_buffer.SlowBuffer) {
    _buffer.SlowBuffer = function SlowBuffer(size) {
        return Buffer.allocUnsafe(+size || 0);
    };
    _buffer.SlowBuffer.prototype = Buffer.prototype;
}

const mongoose = require('mongoose');
const dotenv = require('dotenv');

//Handling uncaught exceptions
process.on('uncaughtException', err => {
  console.log('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.log(err.name, err.message);
  console.log(err.stack);
  process.exit(1);
});

// Configuring environment variables
dotenv.config({ path: './.env' });
const app = require('./app');

const rawDbUri = process.env.DATABASE || process.env.MONGO_URI;

if (!rawDbUri) {
  throw new Error('Missing database URI. Set DATABASE or MONGO_URI in .env');
}

const DB = rawDbUri.includes('<password>')
  ? rawDbUri.replace('<password>', process.env.DATABASE_PASSWORD || '')
  : rawDbUri;

//Establishing conection with the database. Connection string in config.env
mongoose
  .connect(DB)
  .then(() => console.log('DB connection successful!'))
  .catch((err) => console.error('DB connection error:', err));

const port = 8000;
const server = app.listen(port, () => {
  console.log(`App running on port ${port}...`);
});

//Handling unhandled rejections
process.on('unhandledRejection', err => {
  console.log('UNHANDLED REJECTION! 💥 Shutting down...');
  console.log(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});
//Handling SIGTERM
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM RECEIVED. Shutting down gracefully');
  server.close(() => {
    console.log('💥 Process terminated!');
  });
});