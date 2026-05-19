// =============================================================================
// packages/ai/src/index.ts
//
// Row 20 — AI Gateway: Public API
//
// Import from "@oneatlas/ai" everywhere.
// =============================================================================

// Gateway
export { AIGateway, gateway } from "./gateway";

// Types
export type {
  AIProvider,
  AIProviderClient,
  CompletionRequest,
  CompletionResponse,
  JsonCompletionResponse,
  GatewayConfig,
  ErrorDiagnostic,
  ModelTier,
  ProviderRetryEvent,
  ProviderSelectionEvent,
  UsageRecord,
} from "./types";
export { AIGatewayError, diagnoseError } from "./types";

// Model registry helpers
export { getModelId, getModelCost, estimateCostCents } from "./models";

// Usage tracking
export { trackUsage, getOrgUsage, getOrgUsageSummary } from "./usage";

// Cache (for manual cache invalidation)
export { getCachedResponse, setCachedResponse, invalidateCachedResponse } from "./cache/responseCache";

// Providers (exported so callers can instantiate directly if needed)
export { AnthropicProvider } from "./providers/anthropic";
export { OpenAIProvider }    from "./providers/openai";
export { GoogleProvider }    from "./providers/google";
export { DeepSeekProvider }  from "./providers/deepseek";
export { GroqProvider }      from "./providers/groq";
export { OpenRouterProvider } from "./providers/openrouter";

// Team 3 Synthesis/Understanding Engine Exports
export { ModelRouter } from "./gateway/router/model.router";
export { UnderstandingOrchestrator } from "./understanding/orchestrator/understanding.orchestrator";
export { PIPELINE_STEPS } from "./workflows/pipeline/generation.pipeline";
export type { PipelineContext } from "./workflows/pipeline/generation.pipeline";
export { retryService } from "./workflows/optimization/retry.service";
export { runGenerationPipeline } from "./workflows";
export type { AppUnderstanding } from "./shared/types/app-understanding.types";
export type { GenerationResult } from "./shared/types/generation.types";
