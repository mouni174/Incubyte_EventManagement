import request from 'supertest';
import app from '../src/app';

describe('Express application middleware', () => {
  it('returns CORS headers for cross-origin requests and preflight checks', async () => {
    const origin = 'http://localhost:5173';

    const getResponse = await request(app)
      .get('/api/health')
      .set('Origin', origin);
    const preflightResponse = await request(app)
      .options('/api/events')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'GET');

    expect(getResponse.status).toBe(200);
    expect(getResponse.headers['access-control-allow-origin']).toBe('*');
    expect(preflightResponse.status).toBe(204);
    expect(preflightResponse.headers['access-control-allow-origin']).toBe('*');
  });

  it('returns a JSON error response for malformed JSON request bodies', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(response.status).toBe(400);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      status: 'error',
      message: 'Invalid JSON request body',
    });
  });
});