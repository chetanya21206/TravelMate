const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = (
    process.env.OPENROUTER_API_KEY ||
    process.env.VITE_OPENROUTER_API_KEY ||
    ''
  ).trim();

  if (!apiKey) {
    return res.status(503).json({
      code: 'NO_SERVER_KEY',
      error:
        'OpenRouter API key is not configured on this server. Add OPENROUTER_API_KEY in Vercel Environment Variables and redeploy.',
    });
  }

  try {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

    if (!body.model || !Array.isArray(body.messages)) {
      return res.status(400).json({ error: 'Invalid chat completion payload' });
    }

    const upstream = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': req.headers?.origin || req.headers?.referer || 'https://travelmate.vercel.app',
        'X-Title': 'TravelMate - Matey AI',
      },
      body: JSON.stringify({
        model: body.model,
        messages: body.messages,
        max_tokens: body.max_tokens ?? 900,
        temperature: body.temperature ?? 0.55,
        ...(body.reasoning ? { reasoning: body.reasoning } : {}),
      }),
    });

    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader('Content-Type', 'application/json');
    return res.send(text);
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Upstream OpenRouter proxy error',
    });
  }
}
