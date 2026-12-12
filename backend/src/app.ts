
import cors from 'cors';
import express from 'express';
import authRoutes from './routes/auth.routes';
import bookingRoutes from './routes/bookings.routes';
import eventRoutes from './routes/events.routes';

const app = express();

app.use(cors());

// Parse incoming JSON request bodies
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api', bookingRoutes);

// Health-check endpoint
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Event Ticket Booking API is running'
  });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid JSON request body',
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'Internal server error',
    });
  },
);

export default app;
