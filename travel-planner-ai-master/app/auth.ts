// Auth token is managed client-side via localStorage (see AuthContext)
// This file kept for compatibility; server actions should use Authorization header directly.
export async function getAuthToken(): Promise<string | undefined> {
  return undefined;
}
