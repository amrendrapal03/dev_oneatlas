// =============================================================================
// packages/ai/src/types.ts
//
// Row 20 — AI Gateway: Core Types
//
// All shared types for the AI abstraction layer.
// Providers are swappable behind these interfaces.
// =============================================================================

// ── Provider identifiers ──────────────────────────────────────────────────────

export type AIProvider = "anthropic" | "openai" | "google" | "deepseek" | "groq" | "openrouter";

// ── Tier determines which model to pick ──────────────────────────────────────

export type ModelTier =
  | "fast"   // cheap, low-latency — CRUD, boilerplate, UI gen
  | "smart"; // high-quality reasoning — complex generation

// ── Message format (normalized, OpenAI-compatible) ───────────────────────────

export interface AIMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

// ── Completion request ────────────────────────────────────────────────────────

export interface CompletionRequest {
  messages: AIMessage[];
  systemPrompt?: string;
  /**
   * Which tier to use. Gateway picks the right model per provider.
   * Default: "smart"
   */
  tier?: ModelTier;
  /**
   * Explicit provider override. If omitted the gateway infers it from `model`
   * or falls back to the configured default provider.
   */
  provider?: AIProvider;
  /**
   * Explicit model override. When provided, providers use this exact model ID.
   * Useful for frontend model pickers (for example: gemini-1.5-flash).
   */
  model?: string;
  /**
   * Max output tokens. Default: 4096.
   */
  maxTokens?: number;
  /**
   * 0–1 temperature. Default: 0.2 for generation tasks.
   */
  temperature?: number;
  /**
   * If true, force JSON output (adds system instruction + validates).
   */
  jsonMode?: boolean;
  /**
   * Optional cache key. If provided, response is cached in Redis.
   * Use a deterministic string (e.g. hash of prompt).
   */
  cacheKey?: string;
  /**
   * Cache TTL in seconds. Default: 3600 (1 hr).
   */
  cacheTtl?: number;
  /**
   * Optional callback triggered when a provider fails and is falling back.
   */
  onFallback?: (provider: AIProvider, error: any, nextProvider?: AIProvider) => void;
}

// ── Completion response ───────────────────────────────────────────────────────

export interface CompletionResponse {
  text: string;
  provider: AIProvider;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  /** True if the response was served from cache */
  cached: boolean;
  /** Wall-clock latency in ms (0 if cached) */
  latencyMs: number;
}

// ── Structured JSON completion ────────────────────────────────────────────────

export interface JsonCompletionResponse<T = unknown> extends CompletionResponse {
  data: T;
}

// ── Token usage tracking ─────────────────────────────────────────────────────

export interface UsageRecord {
  provider: AIProvider;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  tier: ModelTier;
  cached: boolean;
  latencyMs: number;
  timestamp: string;
  /** Optional org/project for per-tenant tracking */
  orgId?: string;
  projectId?: string;
}

// ── Gateway config ────────────────────────────────────────────────────────────

export interface GatewayConfig {
  /** Primary provider to try first */
  defaultProvider: AIProvider;
  /** Fallback provider if primary fails */
  fallbackProvider?: AIProvider;
  /** Enable Redis response caching */
  cacheEnabled: boolean;
  /** Log all completions for cost tracking */
  usageTrackingEnabled: boolean;
  /** Max retry attempts per provider */
  maxRetries: number;
  /** Base delay for exponential backoff (ms) */
  retryBaseDelayMs: number;
}

// ── Provider interface ────────────────────────────────────────────────────────

export interface AIProviderClient {
  readonly name: AIProvider;
  complete(req: CompletionRequest): Promise<CompletionResponse>;
}

// ── Error types ───────────────────────────────────────────────────────────────

export type DiagnosticCode =
  | "INVALID_API_KEY"
  | "INSUFFICIENT_BALANCE"
  | "RATE_LIMITING"
  | "TIMEOUT"
  | "PROVIDER_UNAVAILABLE"
  | "UNKNOWN_ERROR";

export function diagnoseError(err: any): { code: DiagnosticCode; message: string; retryable: boolean } {
  const msg = (err instanceof Error ? err.message : String(err)) || "";
  const lowerMsg = msg.toLowerCase();
  
  let code: DiagnosticCode = "UNKNOWN_ERROR";
  let displayMessage = msg;
  let retryable = false;

  // 1. Timeout
  if (lowerMsg.includes("timeout") || lowerMsg.includes("timed out") || lowerMsg.includes("abort")) {
    code = "TIMEOUT";
    displayMessage = "Request timed out. The provider took too long to respond.";
    retryable = true;
  }
  // 2. Insufficient Balance
  else if (
    err?.statusCode === 402 ||
    lowerMsg.includes("insufficient balance") ||
    lowerMsg.includes("insufficient_balance") ||
    lowerMsg.includes("quota") ||
    lowerMsg.includes("billing") ||
    lowerMsg.includes("credit") ||
    lowerMsg.includes("balance") ||
    lowerMsg.includes("402")
  ) {
    code = "INSUFFICIENT_BALANCE";
    displayMessage = "Insufficient balance or quota exceeded on the AI provider account.";
    retryable = false;
  }
  // 3. Invalid API Key
  else if (
    err?.statusCode === 401 ||
    lowerMsg.includes("invalid api key") ||
    lowerMsg.includes("api_key") ||
    lowerMsg.includes("unauthorized") ||
    lowerMsg.includes("auth") ||
    lowerMsg.includes("invalid key")
  ) {
    code = "INVALID_API_KEY";
    displayMessage = "Invalid API key or unauthorized request. Please check key configuration.";
    retryable = false;
  }
  // 4. Rate Limiting
  else if (
    err?.statusCode === 429 ||
    lowerMsg.includes("rate limit") ||
    lowerMsg.includes("too many requests") ||
    lowerMsg.includes("throttled")
  ) {
    code = "RATE_LIMITING";
    displayMessage = "AI provider rate limit reached. Throttling request.";
    retryable = true;
  }
  // 5. Provider Unavailable
  else if (
    (err?.statusCode && err.statusCode >= 500) ||
    lowerMsg.includes("unavailable") ||
    lowerMsg.includes("bad gateway") ||
    lowerMsg.includes("gateway timeout") ||
    lowerMsg.includes("service unavailable") ||
    lowerMsg.includes("connection") ||
    lowerMsg.includes("fetch failed")
  ) {
    code = "PROVIDER_UNAVAILABLE";
    displayMessage = "AI provider is currently unavailable or returned a server error.";
    retryable = true;
  }

  return { code, message: displayMessage, retryable };
}

export class AIGatewayError extends Error {
  public readonly diagnosticCode: DiagnosticCode;
  public readonly displayMessage: string;

  constructor(
    message: string,
    public readonly provider: AIProvider,
    public readonly statusCode?: number,
    public readonly retryable: boolean = false,
  ) {
    super(message);
    this.name = "AIGatewayError";
    
    // Classify the error using diagnoseError
    const diagnosis = diagnoseError(this);
    this.diagnosticCode = diagnosis.code;
    this.displayMessage = diagnosis.message;
  }
}
