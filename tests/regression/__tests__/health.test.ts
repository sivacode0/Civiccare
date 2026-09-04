import axios from 'axios';
import { API_URL } from '../test-utils';

test('Backend health endpoint returns 200', async () => {
  const res = await axios.get(`${API_URL}/health`);
  expect(res.status).toBe(200);
  expect(res.data).toHaveProperty('status');
});
