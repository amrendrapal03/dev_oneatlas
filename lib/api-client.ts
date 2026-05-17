/**
 * API Client Service
 * Frontend service to communicate with backend API
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  details?: unknown;
}

export class APIClient {
  private baseURL: string;
  private timeout: number;

  constructor(baseURL: string = API_BASE_URL, timeout: number = 30000) {
    this.baseURL = baseURL;
    this.timeout = timeout;
  }

  private buildURL(path: string): string {
    return `${this.baseURL}${path}`;
  }

    async request<T>(
    method: string,
    path: string,
    data?: unknown,
    headers?: Record<string, string>
  ): Promise<APIResponse<T>> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      let authHeader: Record<string, string> = {};
      if (typeof window !== "undefined" && (window as any).Clerk?.session) {
        try {
          const token = await (window as any).Clerk.session.getToken();
          if (token) authHeader["Authorization"] = `Bearer ${token}`;
        } catch (e) {
          console.warn("Failed to retrieve Clerk token for API request");
        }
      }

      const response = await fetch(this.buildURL(path), {
        method,
        headers: {
          "Content-Type": "application/json",
          ...authHeader,
          ...headers,
        },
        body: data ? JSON.stringify(data) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${method} ${path}`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async get<T>(path: string): Promise<APIResponse<T>> {
    return this.request<T>("GET", path);
  }

  async post<T>(path: string, data: unknown): Promise<APIResponse<T>> {
    return this.request<T>("POST", path, data);
  }

  async put<T>(path: string, data: unknown): Promise<APIResponse<T>> {
    return this.request<T>("PUT", path, data);
  }

  async delete<T>(path: string): Promise<APIResponse<T>> {
    return this.request<T>("DELETE", path);
  }

  // AI Gateway methods
  async aiHealth() {
    return this.get<{
      status: string;
      service: string;
      providers: Record<string, boolean>;
    }>("/api/v1/ai/health");
  }

  async aiComplete(
    prompt: string,
    model: string,
    options?: { temperature?: number; maxTokens?: number }
  ) {
    return this.post("/api/v1/ai/complete", {
      prompt,
      model,
      ...options,
    });
  }
}

export const apiClient = new APIClient();
export default apiClient;
