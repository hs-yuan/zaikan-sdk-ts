/**
 * Zero-dependency TypeScript client for the zaikan.design REST API.
 * Compatible with Node 22+, Bun, Deno, and Cloudflare Workers.
 */

export interface ZaikanClientOptions {
  apiKey?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export interface EstimateRequest {
  model_id: string;
  resolution?: string;
  duration_sec?: number;
  aspect_ratio?: string;
  quality?: string;
  reference_images?: number;
  reference_videos?: number;
  reference_audios?: number;
  reference_seconds?: number;
}

export interface EstimateResult {
  credits: number;
  unitCredits?: number;
  billing?: "item" | "second" | string;
  [key: string]: unknown;
}

export interface CreateTaskRequest {
  modelId: string;
  params: Record<string, unknown>;
  expectedCredits?: number;
  idempotencyKey?: string;
}

export type TaskStatus = "pending" | "queued" | "processing" | "succeeded" | "failed" | "refunded" | "blocked";

export interface TaskRecord {
  id: string;
  status: TaskStatus;
  [key: string]: unknown;
}

export interface TaskPollResult {
  task: TaskRecord;
  asset?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface PresignRequest {
  fileName: string;
  mime: string;
  sizeBytes: number;
  kind?: "image" | "video";
}

export class ZaikanApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ZaikanApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class ZaikanClient {
  private readonly apiKey?: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: ZaikanClientOptions = {}) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? "https://api.zaikan.design/v1").replace(/\/+$/, "");
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  private async request<T>(path: string, init: RequestInit = {}, requireAuth = false): Promise<T> {
    if (requireAuth && !this.apiKey) {
      throw new Error("API key required. Create one at https://zaikan.design/agent (start with im_test_...).");
    }
    const headers = new Headers(init.headers);
    if (this.apiKey) headers.set("Authorization", `Bearer ${this.apiKey}`);
    if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

    const response = await this.fetchImpl(`${this.baseUrl}${path}`, { ...init, headers });
    const text = await response.text();
    let payload: any = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = text;
    }

    if (!response.ok) {
      const code = payload?.error?.code;
      const message = payload?.error?.message ?? `Request failed (${response.status})`;
      throw new ZaikanApiError(message, response.status, code, payload);
    }

    return (payload && typeof payload === "object" && "data" in payload ? payload.data : payload) as T;
  }

  /** Public: fetch enabled model catalog, pricing, and 24h health. */
  async listModels(): Promise<Record<string, unknown>> {
    return this.request("/models");
  }

  /** Public: estimate exact credits for a single model configuration (free). */
  async estimate(input: EstimateRequest): Promise<EstimateResult> {
    return this.request("/models/estimate", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  /** Public: compare credit estimates across multiple configurations in one call (free). */
  async estimateBatch(items: EstimateRequest[]): Promise<{ prices: Record<string, EstimateResult> }> {
    return this.request("/models/estimates", {
      method: "POST",
      body: JSON.stringify({ items }),
    });
  }

  /** Request a 15-minute presigned upload URL for a local image or video. */
  async presignUpload(input: PresignRequest): Promise<{ uploadUrl: string; [key: string]: unknown }> {
    return this.request(
      "/uploads/presign",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      true,
    );
  }

  /** Submit an image, video, or editing task. Pass expectedCredits and idempotencyKey for safety. */
  async createTask(input: CreateTaskRequest): Promise<{ task: TaskRecord }> {
    return this.request(
      "/tasks/create",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      true,
    );
  }

  /** Fetch current status, credit charges/refunds, and output asset details. */
  async getTask(taskId: string): Promise<TaskPollResult> {
    return this.request(`/tasks/${encodeURIComponent(taskId)}`, {}, true);
  }

  /** Poll until a task reaches succeeded, failed, refunded, or blocked. */
  async waitForTask(
    taskId: string,
    options: { intervalMs?: number; timeoutMs?: number } = {},
  ): Promise<TaskPollResult> {
    const intervalMs = options.intervalMs ?? 2500;
    const timeoutMs = options.timeoutMs ?? 10 * 60 * 1000;
    const started = Date.now();

    while (true) {
      const result = await this.getTask(taskId);
      if (["succeeded", "failed", "refunded", "blocked"].includes(result.task.status)) {
        return result;
      }
      if (Date.now() - started >= timeoutMs) {
        throw new Error(`Timed out waiting for task ${taskId} after ${timeoutMs}ms`);
      }
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }
}
