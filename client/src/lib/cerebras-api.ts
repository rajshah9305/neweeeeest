interface CerebrasConfig {
  apiKey: string;
  baseURL: string;
  model: string;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatCompletionOptions {
  messages: ChatMessage[];
  stream?: boolean;
  max_completion_tokens?: number;
  temperature?: number;
  top_p?: number;
}

class CerebrasAPI {
  private config: CerebrasConfig;

  constructor(config: Partial<CerebrasConfig> = {}) {
    this.config = {
      apiKey: config.apiKey || import.meta.env.VITE_CEREBRAS_API_KEY || process.env.CEREBRAS_API_KEY || '',
      baseURL: config.baseURL || 'https://api.cerebras.ai/v1',
      model: config.model || 'llama-4-maverick-17b-128e-instruct',
    };
  }

  async chatCompletion(options: ChatCompletionOptions): Promise<Response> {
    const response = await fetch(`${this.config.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: options.messages,
        stream: options.stream || false,
        max_completion_tokens: options.max_completion_tokens || 32768,
        temperature: options.temperature || 0.6,
        top_p: options.top_p || 0.9,
      }),
    });

    if (!response.ok) {
      throw new Error(`Cerebras API error: ${response.status} ${response.statusText}`);
    }

    return response;
  }

  async streamChatCompletion(
    options: ChatCompletionOptions,
    onChunk: (chunk: string) => void
  ): Promise<void> {
    const response = await this.chatCompletion({ ...options, stream: true });
    
    if (!response.body) {
      throw new Error('No response body for streaming');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              return;
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              
              if (content) {
                onChunk(content);
              }
            } catch (error) {
              console.error('Error parsing stream chunk:', error);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  async generateUICode(prompt: string): Promise<string> {
    const systemMessage = `You are a CrewAI agent specialized in generating production-ready React/Next.js UI components. 
Generate clean, modern, accessible components using Tailwind CSS. 
Focus on responsive design, semantic HTML, and performance optimization.`;

    const response = await this.chatCompletion({
      messages: [
        { role: 'system', content: systemMessage },
        { role: 'user', content: prompt },
      ],
    });

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  }

  setModel(model: string): void {
    this.config.model = model;
  }

  getModel(): string {
    return this.config.model;
  }

  isConfigured(): boolean {
    return !!this.config.apiKey;
  }
}

export const cerebrasAPI = new CerebrasAPI();
export type { ChatMessage, ChatCompletionOptions };
