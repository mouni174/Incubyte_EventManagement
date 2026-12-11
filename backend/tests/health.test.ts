import request from 'supertest';
import app from '../src/app';

describe('GET /api/health', () => {
  it('should return API health status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      status: 'success',
      message: 'Event Ticket Booking API is running'
    });
  });
});

