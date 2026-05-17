/**
 * AI Gateway Integration
 * Connects backend to the frontend's AI understanding layer
 */

import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";

export interface AIGatewayConfig {
  openaiKey?: string;
  googleKey?: string;
  deepseekKey?: string;
  openrouterKey?: string;
}

export interface AIRequest {
  prompt: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIResponse {
  content: string;
  model: string;
  tokensUsed: number;
}

export class AIGateway {
  private openai?: OpenAI;
  private google?: GoogleGenAI;
  private deepseek?: OpenAI;

  constructor(config: AIGatewayConfig) {
    if (config.openaiKey) {
      this.openai = new OpenAI({ apiKey: config.openaiKey });
    }
    if (config.googleKey) {
      this.google = new GoogleGenAI({ apiKey: config.googleKey });
    }
    if (config.deepseekKey) {
      this.deepseek = new OpenAI({
        apiKey: config.deepseekKey,
        baseURL: "https://api.deepseek.com",
      });
    }
  }

  async generateWithOpenAI(request: AIRequest): Promise<AIResponse> {
    if (!this.openai) {
      throw new Error("OpenAI not configured");
    }

    const response = await this.openai.chat.completions.create({
      model: request.model || "gpt-4o-mini",
      messages: [{ role: "user", content: request.prompt }],
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 2048,
    });

    const content =
      response.choices[0]?.message?.content || "No response generated";

    return {
      content: typeof content === "string" ? content : JSON.stringify(content),
      model: request.model,
      tokensUsed: response.usage?.total_tokens || 0,
    };
  }

  async generateWithGoogle(request: AIRequest): Promise<AIResponse> {
    if (!this.google) {
      throw new Error("Google AI not configured");
    }

    const result = await this.google.models.generateContent({
      model: request.model || "gemini-1.5-pro",
      contents: request.prompt,
    });

    const content = result.text || "No response generated";

    return {
      content,
      model: request.model,
      tokensUsed: 0,
    };
  }

  async generateWithDeepSeek(request: AIRequest): Promise<AIResponse> {
    if (!this.deepseek) {
      throw new Error("DeepSeek not configured");
    }

    const response = await this.deepseek.chat.completions.create({
      model: request.model || "deepseek-chat",
      messages: [{ role: "user", content: request.prompt }],
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 2048,
    });

    const content =
      response.choices[0]?.message?.content || "No response generated";

    return {
      content: typeof content === "string" ? content : JSON.stringify(content),
      model: request.model,
      tokensUsed: response.usage?.total_tokens || 0,
    };
  }

  async generate(request: AIRequest): Promise<AIResponse> {
    const model = request.model.toLowerCase();

    if (model.includes("gpt") || model.includes("o1")) {
      return this.generateWithOpenAI(request);
    } else if (model.includes("gemini")) {
      return this.generateWithGoogle(request);
    } else if (model.includes("deepseek")) {
      return this.generateWithDeepSeek(request);
    } else {
      // Default to Google Gemini for unknown models
      return this.generateWithGoogle({ ...request, model: "gemini-pro" });
    }
  }
}

export default AIGateway;
