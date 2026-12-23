// List queries and SWR fetchers should reject HTTP failures, even with a JSON body.
export async function readJson(response) {
  if (!response.ok) throw new Error(`Request failed (HTTP ${response.status}).`);
  return response.json();
}

// Mutation handlers use the API's success/error fields for toasts and rollback.
export async function readApiResult(response) {
  if (response.ok) return response.json();
  const body = await response.json().catch(() => null);
  const message = [body?.error, body?.message].find(value => typeof value === 'string' && value.trim())
    || `Request failed (HTTP ${response.status}).`;
  return { success: false, error: message, message };
}
