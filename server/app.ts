import express from 'express';
import { apiRouter } from './api';

export const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount the API Router
app.use('/api', apiRouter);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});
