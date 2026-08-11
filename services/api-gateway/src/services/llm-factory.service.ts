import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import prisma from '../db/client';
import { AiProviderType } from '@prisma/client';

export class LlmFactory {
  /**
   * Safely retrieves the Database configuration for a specific unified provider type.
   */
  static async getConfig(provider: AiProviderType, name?: string) {
    const where: any = { provider, isActive: true };
    if (name) where.name = name;

    const config = await prisma.aiProviderConfig.findFirst({
      where,
      orderBy: { createdAt: 'desc' }
    });

    let envKey;
    if (provider === 'OPENAI') envKey = process.env.OPENAI_API_KEY;
    if (provider === 'ANTHROPIC') envKey = process.env.ANTHROPIC_API_KEY;
    if (provider === 'GEMINI') envKey = process.env.GEMINI_API_KEY;

    // For OPEN_SOURCE, API Key is frequently optional (e.g., local Ollama)
    if (provider !== 'OPEN_SOURCE' && !config && !envKey) {
      throw new Error(`Provider ${provider} is not configured or is missing an API key.`);
    }

    if (config && !config.apiKey && envKey) {
       config.apiKey = envKey; // Transparent fallback
    }

    return config;
  }

  /** Gets an initialized OpenAI SDK client */
  static async getOpenAI(overrideKey?: string | null) {
    const config = await this.getConfig('OPENAI');
    const apiKey = overrideKey || config?.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OpenAI API Key is missing.");
    return new OpenAI({ apiKey });
  }

  /** Gets an initialized Open Source SDK proxy (uses OpenAI Schema) */
  static async getOpenSource(configName?: string, overrideKey?: string | null) {
    const config = await this.getConfig('OPEN_SOURCE', configName);
    if (!config || !config.baseUrl) {
      throw new Error("Open Source Gateway is missing a registered Base URL.");
    }
    const apiKey = overrideKey || config.apiKey || 'open-source-dummy-key';
    return new OpenAI({ apiKey, baseURL: config.baseUrl });
  }

  /** Gets an initialized Anthropic SDK client */
  static async getAnthropic(overrideKey?: string | null) {
    const config = await this.getConfig('ANTHROPIC');
    const apiKey = overrideKey || config?.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("Anthropic API Key is missing.");
    return new Anthropic({ apiKey });
  }

  /** Gets an initialized Google Generative AI SDK client */
  static async getGemini(overrideKey?: string | null) {
    const config = await this.getConfig('GEMINI');
    const apiKey = overrideKey || config?.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("Gemini API Key is missing.");
    return new GoogleGenerativeAI(apiKey);
  }

  /**
   * Dynamically retrieves the configuration for whichever provider is flagged
   * as the active Embedding Provider in the database.
   */
  static async getEmbeddingProvider() {
    const config = await prisma.aiProviderConfig.findFirst({
      where: { isEmbeddingProvider: true, isActive: true }
    });

    let envKey;
    if (config?.provider === 'OPENAI') envKey = process.env.OPENAI_API_KEY;
    if (config?.provider === 'GEMINI') envKey = process.env.GEMINI_API_KEY;

    if (!config && !envKey) {
      throw new Error('No active Embedding Provider is configured. Please select one in the Knowledge Studio Settings.');
    }

    if (config && !config.apiKey && envKey) {
       config.apiKey = envKey;
    }

    return config;
  }
}
