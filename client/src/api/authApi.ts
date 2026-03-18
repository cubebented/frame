const BASE = "/api/auth";

export type AuthUser = { id: string; username: string; email: string };
export type AuthResult = { token: string; user: AuthUser };

function getToken() {
  return localStorage.getItem("frame.auth.token");
}

export function getAuthHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function register(
  username: string,
  email: string,
  password: string
): Promise<AuthResult> {
  const res = await fetch(`${BASE}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Registration failed.");
  return data as AuthResult;
}

export async function login(username: string, password: string): Promise<AuthResult> {
  const res = await fetch(`${BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Login failed.");
  return data as AuthResult;
}

export async function fetchMe(): Promise<AuthUser> {
  const res = await fetch(`${BASE}/me`, { headers: getAuthHeaders() });
  if (!res.ok) throw new Error("Not authenticated.");
  const data = await res.json();
  return data.user as AuthUser;
}

export async function updateUsername(username: string): Promise<AuthResult> {
  const res = await fetch(`${BASE}/username`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ username }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to update username.");
  return data as AuthResult;
}

export async function updatePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const res = await fetch(`${BASE}/password`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error ?? "Failed to update password.");
  }
}
