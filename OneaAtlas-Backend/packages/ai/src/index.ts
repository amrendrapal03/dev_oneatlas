// =============================================================================
// packages/ai/src/index.ts
//
// The single canonical public entrypoint for OneAtlas AI packages.
// Callers must import from "@oneatlas/ai" directly.
// =============================================================================

// Consolidated Gateway Orchestrators
export { AIGateway, gateway } from "./gateway/gateway";

// Core and Diagnostic Types
export type {
  AIProvider,
  AIProviderClient,
  CompletionRequest,
  CompletionResponse,
  JsonCompletionResponse,
  GatewayConfig,
  ErrorDiagnostic,
  ProviderRetryEvent,
  ProviderSelectionEvent,
  UsageRecord,
} from "./gateway/types/gateway.types";
export { AIGatewayError, diagnoseError } from "./gateway/types/gateway.types";

// Model Registry Helpers
export { getModelId, getModelCost, estimateCostCents } from "./gateway/config/models.config";
export type { ModelTier } from "./gateway/config/models.config";

// Usage Tracking & Redis Analytics
export { trackUsage, getOrgUsage, getOrgUsageSummary } from "./gateway/usage";

// Cache Utilities
export { getCachedResponse, setCachedResponse, invalidateCachedResponse } from "./cache/responseCache";

// Consolidated Providers (with Backwards Compatible Aliases)
export { ClaudeProvider as AnthropicProvider } from "./gateway/providers/claude.provider";
export { OpenAIProvider } from "./gateway/providers/openai.provider";
export { GeminiProvider as GoogleProvider } from "./gateway/providers/gemini.provider";
export { DeepSeekProvider } from "./gateway/providers/deepseek.provider";
export { GroqProvider } from "./gateway/providers/groq.provider";
export { OpenRouterProvider } from "./gateway/providers/openrouter.provider";
export { MistralProvider } from "./gateway/providers/mistral.provider";

// Team 3 Synthesis/Understanding Engine Exports
export { ModelRouter } from "./gateway/router/model.router";
export { UnderstandingOrchestrator } from "./understanding/orchestrator/understanding.orchestrator";
export { PIPELINE_STEPS } from "./workflows/pipeline/generation.pipeline";
export type { PipelineContext } from "./workflows/pipeline/generation.pipeline";
export { retryService } from "./workflows/optimization/retry.service";
export { runGenerationPipeline } from "./workflows";
export type { AppUnderstanding } from "./shared/types/app-understanding.types";
export type { GenerationResult, GeneratedFile, GeneratedFileType } from "./shared/types/generation.types";
export { generatedOutputValidator } from "./validation/compiler/generated-output.validator";
export {
  GOLDEN_TEMPLATE_FILES,
  GOLDEN_LOCKED_PATH_EXACT,
  GOLDEN_LOCKED_PATH_PREFIXES,
  FORBIDDEN_CONTENT_PATTERNS,
  getGoldenTemplateFiles,
  hasReactHooks,
  isLockedGeneratedPath,
  safeFallbackForFile,
  sanitizeGeneratedFile,
} from "./runtime/golden-template";

// Phase 2: Preview Validation & Safe Component Registry
export { previewValidator } from "./validation/preview/preview.validator";
export type { PreviewValidationIssue, PreviewValidationResult } from "./validation/preview/preview.validator";
export { safeComponentRegistry } from "./validation/registry/safe-component.registry";
export type { ComponentRegistryItem } from "./validation/registry/safe-component.registry";
