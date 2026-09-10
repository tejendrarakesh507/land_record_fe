import { http } from "./client";
import type { User } from "./auth";

export type Role = User["role"];

/** Mirrors backend app/schemas/auth.py UserOut (GET/POST/PATCH /api/users). */
export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string | null;
  last_login_at: string | null;
}

export interface CreateUserBody {
  email: string;
  full_name: string;
  role: Role;
  password: string;
}

export interface UpdateUserBody {
  role?: Role;
  is_active?: boolean;
  password?: string;
}

export async function listUsers(): Promise<AdminUser[]> {
  const { data } = await http.get<AdminUser[]>("/users");
  return data;
}

export async function createUser(body: CreateUserBody): Promise<AdminUser> {
  const { data } = await http.post<AdminUser>("/users", body);
  return data;
}

export async function updateUser(id: string, body: UpdateUserBody): Promise<AdminUser> {
  const { data } = await http.patch<AdminUser>(`/users/${id}`, body);
  return data;
}
