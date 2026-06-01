// Shared, provider-agnostic LLM access. SCORE and BUILD both use this.

export function llmProvider(): 'openai' | 'anthropic' | null {
  if (process.env.OPENAI_API_KEY) return 'openai';
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  return null;
}

export function providerName(): string {
  const p = llmProvider();
  return p === 'openai' ? 'OpenAI' : p === 'anthropic' ? 'Claude' : 'LLM';
}

function defaultModel(provider: 'openai' | 'anthropic'): string {
  return process.env.PLOT_MODEL || (provider === 'openai' ? 'gpt-4o-mini' : 'claude-sonnet-4-6');
}

/** Single-shot completion. Returns text, or null on no-key / failure. */
export async function llmText(prompt: string, maxTokens = 4000): Promise<string | null> {
  const provider = llmProvider();
  if (!provider) return null;
  const model = defaultModel(provider);

  try {
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model, temperature: 0.2, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] }),
      });
      if (!res.ok) {
        console.error(`  (OpenAI HTTP ${res.status} ${await res.text().catch(() => '')})`);
        return null;
      }
      const data: any = await res.json();
      return data?.choices?.[0]?.message?.content ?? null;
    }
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY!, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!res.ok) {
      console.error(`  (Anthropic HTTP ${res.status})`);
      return null;
    }
    const data: any = await res.json();
    return data?.content?.[0]?.text ?? null;
  } catch (err) {
    console.error(`  (LLM error: ${(err as Error).message})`);
    return null;
  }
}

export function extractJson(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  // prefer array, else object
  const ab = text.indexOf('['), ae = text.lastIndexOf(']');
  const ob = text.indexOf('{'), oe = text.lastIndexOf('}');
  if (ab !== -1 && (ob === -1 || ab < ob)) return text.slice(ab, ae + 1);
  if (ob !== -1) return text.slice(ob, oe + 1);
  return text.trim();
}
