

/**
 * Helper to perform API requests to the backend.
 * It automatically prefixes with `/api` (handled by Vite proxy) and adds
 * an Authorization header when a token is present in the auth context.
 *
 * @param endpoint - API endpoint relative to the `/api` base, e.g. `/auth/login`.
 * @param options - Fetch options (method, headers, body, etc.).
 */
export async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = localStorage.getItem('civiccare_token');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    // Attempt to parse error JSON; fallback to status text.
    let errorMsg = response.statusText;
    try {
      const errData = await response.json();
      errorMsg = errData.error || JSON.stringify(errData);
    } catch (_) {}
    throw new Error(errorMsg);
  }

  // If response has no content (e.g., 204), return null.
  if (response.status === 204) return null;
  return response.json();
}
