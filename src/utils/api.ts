import {
  AccessRequestItem,
  AccessRequestStatus,
  AuthSessionState,
  PublishedVersionInfo,
} from '../types';

// Token kept strictly in JS memory (never stored in localStorage/sessionStorage)
let sessionTokenInMemory: string | null = null;

export function setInMemoryToken(token: string | null): void {
  sessionTokenInMemory = token;
}

export function getInMemoryToken(): string | null {
  return sessionTokenInMemory;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (sessionTokenInMemory) {
    headers.set('Authorization', `Bearer ${sessionTokenInMemory}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      typeof data?.error === 'string' ? data.error : `Erreur serveur (${res.status})`
    ) as Error & { status?: number; requestStatus?: AccessRequestStatus };
    err.status = res.status;
    if (typeof data?.status === 'string') {
      err.requestStatus = data.status as AccessRequestStatus;
    }
    throw err;
  }

  return data as T;
}

export async function fetchAuthStatus(): Promise<AuthSessionState> {
  const data = await apiRequest<AuthSessionState>('/api/auth/status');
  if (!data.authenticated) {
    sessionTokenInMemory = null;
  }
  return data;
}

export async function claimAdminSecret(secretCode: string): Promise<{
  role: 'admin';
  fullName: string;
}> {
  const data = await apiRequest<{ token: string; role: 'admin'; fullName: string }>(
    '/api/auth/admin/claim',
    {
      method: 'POST',
      body: JSON.stringify({ secretCode }),
    }
  );
  sessionTokenInMemory = data.token;
  return { role: data.role, fullName: data.fullName };
}

export async function loginAdmin(secretCode: string): Promise<{
  role: 'admin';
  fullName: string;
}> {
  const data = await apiRequest<{ token: string; role: 'admin'; fullName: string }>(
    '/api/auth/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ secretCode }),
    }
  );
  sessionTokenInMemory = data.token;
  return { role: data.role, fullName: data.fullName };
}

export async function submitAccessRequest(payload: {
  fullName: string;
  contact: string;
  passcode: string;
  note: string;
}): Promise<{
  requestId: string;
  fullName: string;
  contact: string;
  status: AccessRequestStatus;
}> {
  return apiRequest('/api/auth/request-access', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function checkRequestStatus(
  contact: string,
  passcode: string
): Promise<{
  authenticated: boolean;
  status: AccessRequestStatus;
  fullName: string;
  role?: 'user';
}> {
  const data = await apiRequest<{
    authenticated: boolean;
    status: AccessRequestStatus;
    fullName: string;
    role?: 'user';
    token?: string;
  }>('/api/auth/request-status', {
    method: 'POST',
    body: JSON.stringify({ contact, passcode }),
  });

  if (data.authenticated && data.token) {
    sessionTokenInMemory = data.token;
  }
  return {
    authenticated: data.authenticated,
    status: data.status,
    fullName: data.fullName,
    role: data.role,
  };
}

export async function loginApprovedUser(
  contact: string,
  passcode: string
): Promise<{
  role: 'user';
  fullName: string;
}> {
  const data = await apiRequest<{
    authenticated: boolean;
    token: string;
    role: 'user';
    fullName: string;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ contact, passcode }),
  });
  sessionTokenInMemory = data.token;
  return { role: data.role, fullName: data.fullName };
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } finally {
    sessionTokenInMemory = null;
  }
}

export async function verifyServerModuleAccess(): Promise<{
  authorized: boolean;
  role: 'admin' | 'user';
  fullName: string;
}> {
  return apiRequest('/api/modules/access');
}

export async function fetchAdminRequests(): Promise<AccessRequestItem[]> {
  const data = await apiRequest<{ requests: AccessRequestItem[] }>('/api/admin/requests');
  return data.requests;
}

export async function approveAccessRequest(id: string): Promise<AccessRequestItem> {
  const data = await apiRequest<{ request: AccessRequestItem }>(
    `/api/admin/requests/${encodeURIComponent(id)}/approve`,
    { method: 'POST' }
  );
  return data.request;
}

export async function rejectAccessRequest(id: string): Promise<AccessRequestItem> {
  const data = await apiRequest<{ request: AccessRequestItem }>(
    `/api/admin/requests/${encodeURIComponent(id)}/reject`,
    { method: 'POST' }
  );
  return data.request;
}

export async function revokeAccessRequest(id: string): Promise<AccessRequestItem> {
  const data = await apiRequest<{ request: AccessRequestItem }>(
    `/api/admin/requests/${encodeURIComponent(id)}/revoke`,
    { method: 'POST' }
  );
  return data.request;
}

export async function deleteAccessRequest(id: string): Promise<void> {
  await apiRequest(`/api/admin/requests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchPublishedVersion(): Promise<PublishedVersionInfo> {
  return apiRequest<PublishedVersionInfo>(`/api/version?t=${Date.now()}`);
}
