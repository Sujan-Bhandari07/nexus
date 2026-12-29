import axios from "axios";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export function getGraphQLUrl(apiUrl: string): string {
  const normalizedApiUrl = apiUrl.replace(/\/+$/, "");
  return `${normalizedApiUrl.replace(/\/api$/i, "")}/graphql`;
}

export const GRAPHQL_URL = getGraphQLUrl(API_URL);

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15000,
});

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const message: unknown = error.response?.data?.message;
    if (typeof message === "string" && message.length > 0) return message;
    if (Array.isArray(message) && message.every((item) => typeof item === "string")) {
      return message.join(", ");
    }
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        window.location.assign(`/login?returnTo=${encodeURIComponent(returnTo)}`);
      }
    }
    return Promise.reject(error);
  },
);
