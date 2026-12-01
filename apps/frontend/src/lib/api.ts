import type { AuthUser, LeaderboardEntry } from "@/types/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type Envelope<T> = { message: string; data: T };

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("Can't reach the server. Is the API running?", 0);
  }

  const body = (await res.json().catch(() => null)) as Partial<Envelope<T>> | null;

  if (!res.ok) {
    throw new ApiError(body?.message ?? "An unexpected error occurred", res.status);
  }

  return body?.data as T;
}

type AuthPayload = { token: string; user: { id: string; email: string; username: string } };

export function apiRegister(email: string, password: string) {
  return request<AuthPayload>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function apiLogin(email: string, password: string) {
  return request<AuthPayload>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function apiMe(token: string) {
  return request<AuthUser>("/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function apiLeaderboard(limit = 10) {
  return request<LeaderboardEntry[]>(`/leaderboard?limit=${limit}`);
}
