import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config.js';
import apiRouter from './routes/index.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', env: config.nodeEnv });
});

app.use('/api', apiRouter);

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.listen(config.port, () => {
  console.log(`API server listening on http://localhost:${config.port}`);
});