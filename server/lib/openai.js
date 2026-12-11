// One small helper that talks to OpenAI. The API key never leaves the server.

function fail(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export async function askOpenAI({ system, user, json = false, maxTokens = 1500 }) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw fail('AI is not set up yet. Add OPENAI_API_KEY to the Vercel project settings.', 503);

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.3,
      max_tokens: maxTokens,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  if (!res.ok) {
    console.error('OpenAI request failed with status', res.status);
    throw fail('The AI service could not answer right now. Try again in a moment.', 502);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content?.trim() || '';
  if (!json) return text;
  try {
    return JSON.parse(text);
  } catch {
    throw fail('The AI reply could not be read. Try again.', 502);
  }
}
