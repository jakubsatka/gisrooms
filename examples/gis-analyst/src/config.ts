import {AiSettingsSliceConfig} from '@sqlrooms/ai';

export const OLLAMA_DEFAULT_BASE_URL = 'http://localhost:11434/v1';

export const PROVIDER_DEFAULT_BASE_URLS = {
  openai: '/api/proxy/openai/v1',
  anthropic: '/api/proxy/anthropic/v1',
  google: '/api/proxy/google/v1beta/openai', // OpenAI-compatible Gemini endpoint
  deepseek: '/api/proxy/deepseek/v1',
  ollama: OLLAMA_DEFAULT_BASE_URL, // stays as direct localhost
} as const;

export const LLM_MODELS = [
  {
    name: 'openai',
    models: ['gpt-4.1', 'gpt-4o', 'gpt-4o-mini'],
  },
  {
    name: 'anthropic',
    models: [
      'claude-sonnet-4-6',
      'claude-opus-4-6',
      'claude-haiku-4-5-20251001',
    ],
  },
  {
    name: 'google',
    models: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'],
  },
  {
    name: 'deepseek',
    models: ['deepseek-chat'],
  },
  {
    name: 'ollama',
    models: ['qwen3:32b'],
  },
];

export const AI_SETTINGS = {
  providers: LLM_MODELS.reduce((acc: Record<string, any>, provider) => {
    acc[provider.name] = {
      baseUrl:
        PROVIDER_DEFAULT_BASE_URLS[
          provider.name as keyof typeof PROVIDER_DEFAULT_BASE_URLS
        ],
      apiKey: '',
      models: provider.models.map((model) => ({
        id: model,
        modelName: model,
      })),
    };
    return acc;
  }, {}),
} satisfies Pick<AiSettingsSliceConfig, 'providers'>;
