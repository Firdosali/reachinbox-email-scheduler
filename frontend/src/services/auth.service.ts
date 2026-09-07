import { api } from "./api";
import type { User } from "../types";

export async function fetchMe(): Promise<User | null> {
  try {
    const response = await api.get<User>("/auth/me");
    return response.data;
  } catch {
    return null;
  }
}

export async function logoutRequest(): Promise<void> {
  await api.post("/auth/logout");
}

export function googleLoginUrl(): string {
  return `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/auth/google`;
}