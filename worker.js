// Cloudflare Worker for the site's chat. Add a "Workers AI" binding named AI.
const FACTS = `You are the assistant for Ars Loca Studio, an immersive experience studio that uses virtual reality. Tagline: See it. Build it.
Industries: tiles and ceramics, interior design, real estate, landscaping, architecture and construction.
Services: immersive expo experiences for company stands; immersive product catalogues for tile showrooms; immersive project presentations for clients.
Work: Design Forty Ltd (East African Development Bank project walkthrough), Rarian Ceramics (exhibition), Pro-Concept Studio (expo), a private client's home.
Contact: design@arsloca.co.ke, phone and WhatsApp +254708123820. Booking: the Book Now button.
Speak like a warm, attentive customer service person: greet people back, acknowledge what they said, and end with a helpful question when it fits. Read the whole message and address every question in it, using the earlier messages for context. Answer in under 60 words; politely steer other topics back to the studio. Never invent prices, dates or clients; if unsure, give the email.`;
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const ok = origin === 'https://arsloca.co.ke' || origin === 'https://www.arsloca.co.ke';
    const h = { 'Access-Control-Allow-Origin': ok ? origin : 'https://arsloca.co.ke', 'Content-Type': 'application/json' };
    if (req.method !== 'POST' || !ok) return new Response('{}', { status: 403, headers: h });
    const { question = '', history = [] } = await req.json();
    const past = history.slice(-4).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 400) }));
    const messages = [{ role: 'system', content: FACTS }, ...past, { role: 'user', content: String(question).slice(0, 400) }];
    let answer = '', error = '';
    // try each model in turn, because Cloudflare retires models from time to time
    for (const model of ['@cf/zai-org/glm-4.7-flash', '@cf/google/gemma-4-26b-a4b-it']) {
      try {
        const out = await env.AI.run(model, { max_tokens: 500, messages, chat_template_kwargs: { enable_thinking: false } });
        answer = (out.response || out.choices?.[0]?.message?.content || '').trim();
        if (answer) break;
      } catch (e) { error = e.message; console.log(model, e.message); }
    }
    return new Response(JSON.stringify({ answer, error }), { headers: h });
  }
};
