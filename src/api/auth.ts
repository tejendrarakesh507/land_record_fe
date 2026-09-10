import { http } from "./client";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "reviewer" | "operator";
}

export async function login(email: string, password: string) {
  const { data } = await http.post<{ access_token: string; user: User }>(
    "/auth/login",
    { email, password },
  );
  return data;
}

export async function fetchMe(): Promise<User> {
  const { data } = await http.get<User>("/auth/me");
  return data;
}

export async function logout(): Promise<void> {
  await http.post("/auth/logout");
}
