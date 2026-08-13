import { AuthResponse } from '../types/auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    email: string;
  };
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Request failed');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  register: (email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getTodos: (token: string, all = false) =>
    request<TodoItem[]>(`/todos${all ? '?all=true' : ''}`, {}, token),

  createTodo: (token: string, title: string) =>
    request<TodoItem>(
      '/todos',
      {
        method: 'POST',
        body: JSON.stringify({ title }),
      },
      token,
    ),

  updateTodo: (token: string, todoId: string, payload: Partial<TodoItem>) =>
    request<TodoItem>(
      `/todos/${todoId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token,
    ),

  deleteTodo: (token: string, todoId: string) =>
    request<{ success: boolean }>(
      `/todos/${todoId}`,
      {
        method: 'DELETE',
      },
      token,
    ),

  deleteAnyTodo: (token: string, todoId: string) =>
    request<{ success: boolean }>(
      `/todos/any/${todoId}`,
      {
        method: 'DELETE',
      },
      token,
    ),

  getUsers: (token: string, page = 1, limit = 20) =>
    request<{
      items: Array<{ id: string; email: string; role: string; createdAt: string }>;
      total: number;
      page: number;
      limit: number;
    }>(`/users?page=${page}&limit=${limit}`, {}, token),

  updateRole: (token: string, userId: string, role: string) =>
    request<{ id: string; email: string; role: string }>(
      `/users/${userId}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      },
      token,
    ),
};
