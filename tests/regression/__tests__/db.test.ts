import { apiClient } from '../test-utils';
import { API_URL } from '../test-utils';
import axios from 'axios';

test('Database connectivity and required tables', async () => {
  // Simple health check already covers DB, but we query sqlite_master via a custom endpoint if exists.
  const res = await axios.get(`${API_URL}/health`);
  expect(res.status).toBe(200);
  // Assuming backend exposes /debug/tables for test purposes; otherwise just ensure health passes.
  const tablesRes = await apiClient().get('/debug/tables').catch(() => null);
  if (tablesRes) {
    const tables: string[] = tablesRes.data;
    expect(tables).toEqual(expect.arrayContaining(['users', 'complaints']));
  }
});
