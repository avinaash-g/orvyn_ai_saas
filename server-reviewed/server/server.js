// import 'dotenv/config';
// import express from 'express';
// import cors from 'cors';
// import morgan from 'morgan';
// import multer from 'multer';
// import { clerkMiddleware } from '@clerk/express';
// import sql from './configs/db.js';
// import aiRouter from './routes/aiRoutes.js';
// import connectCloudinary from './configs/cloudinary.js';
// import userRouter from './routes/userRoutes.js';
// import agentRouter from './routes/agentRoutes.js';
// import { securityHeaders } from './middlewares/security.js';
// import { apiLimiter } from './middlewares/rateLimit.js';

// const app = express();

// await connectCloudinary();


// if (process.env.TRUST_PROXY === '1') {
//   app.set('trust proxy', 1);
// }

// app.disable('x-powered-by');
// app.use(securityHeaders);


// const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000')
//   .split(',')
//   .map((origin) => origin.trim())
//   .filter(Boolean);

// app.use(cors({
//   origin: (origin, callback) => {
    
//     if (!origin || allowedOrigins.includes(origin)) {
//       return callback(null, true);
//     }
//     return callback(new Error(`CORS: origin "${origin}" is not allowed.`));
//   },
//   credentials: true
// }));


// app.use(express.json({ limit: '512kb' }));
// app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// app.use(clerkMiddleware({
//   publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
//   secretKey: process.env.CLERK_SECRET_KEY
// }));

// app.use(apiLimiter);

// app.get('/', (req, res) => res.send('🚀 Agentic AI Server is Live...'));


// app.get('/health', async (req, res) => {
//   try {
//     await sql`SELECT 1`;
//     res.json({ success: true, status: 'ok', db: 'connected', uptimeSec: Math.floor(process.uptime()) });
//   } catch (error) {
//     res.status(503).json({ success: false, status: 'degraded', db: 'unreachable', message: error.message });
//   }
// });

// app.use('/api/agent', agentRouter);
// app.use('/api/ai', aiRouter);
// app.use('/api/user', userRouter);


// app.use((req, res) => {
//   res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
// });


// app.use((err, req, res, next) => {
//   if (err instanceof multer.MulterError) {
//     return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
//   }

//   if (err?.message?.startsWith('CORS:')) {
//     return res.status(403).json({ success: false, message: err.message });
//   }

//   if (err?.type === 'entity.parse.failed') {
//     return res.status(400).json({ success: false, message: 'Malformed JSON body.' });
//   }

//   console.error('❌ [Unhandled Error]:', err);
//   res.status(err.status || 500).json({
//     success: false,
//     message: process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message
//   });
// });

// const PORT = process.env.PORT || 3000;

// const server = app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
// });


// const shutdown = (signal) => {
//   console.log(`\n${signal} received. Shutting down gracefully...`);
//   server.close(() => {
//     console.log('HTTP server closed.');
//     process.exit(0);
//   });

  
//   setTimeout(() => {
//     console.error('Forced shutdown after timeout.');
//     process.exit(1);
//   }, 10_000).unref();
// };

// process.on('SIGTERM', () => shutdown('SIGTERM'));
// process.on('SIGINT', () => shutdown('SIGINT'));


import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import multer from 'multer';
import { clerkMiddleware } from '@clerk/express';
import sql from './configs/db.js';
import aiRouter from './routes/aiRoutes.js';
import connectCloudinary from './configs/cloudinary.js';
import userRouter from './routes/userRoutes.js';
import agentRouter from './routes/agentRoutes.js';
import { securityHeaders } from './middlewares/security.js';
import { apiLimiter } from './middlewares/rateLimit.js';

const app = express();

await connectCloudinary();

if (process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(securityHeaders);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5174,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS: origin "${origin}" is not allowed.`));
  },
  credentials: true
}));

app.use(express.json({ limit: '512kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(clerkMiddleware({
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
  secretKey: process.env.CLERK_SECRET_KEY
}));

app.use(apiLimiter);

app.get('/', (req, res) => res.send('🚀 Agentic AI Server is Live...'));

app.get('/health', async (req, res) => {
  try {
    await sql`SELECT 1`;
    res.json({ success: true, status: 'ok', db: 'connected', uptimeSec: Math.floor(process.uptime()) });
  } catch (error) {
    res.status(503).json({ success: false, status: 'degraded', db: 'unreachable', message: error.message });
  }
});

app.use('/api/agent', agentRouter);
app.use('/api/ai', aiRouter);
app.use('/api/user', userRouter);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
  }

  if (err?.message?.startsWith('CORS:')) {
    return res.status(403).json({ success: false, message: err.message });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Malformed JSON body.' });
  }

  console.error('❌ [Unhandled Error]:', err);
  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error.' : err.message
  });
});

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

const shutdown = (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));