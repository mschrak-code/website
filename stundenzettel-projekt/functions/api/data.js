function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function authenticate(request, env) {
  const header = request.headers.get("Authorization") || "";
  const token = header.replace("Bearer ", "").trim();
  if (!token) return null;
  const username = await env.STUNDEN_KV.get(`session:${token}`);
  return username;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.STUNDEN_KV) {
    return json({ error: "KV-Speicher ist nicht verbunden." }, 500);
  }
  const username = await authenticate(request, env);
  if (!username) return json({ error: "Nicht angemeldet." }, 401);

  const raw = await env.STUNDEN_KV.get(`data:${username}`);
  const data = raw ? JSON.parse(raw) : { rate: 10, days: {} };
  return json(data);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.STUNDEN_KV) {
    return json({ error: "KV-Speicher ist nicht verbunden." }, 500);
  }
  const username = await authenticate(request, env);
  if (!username) return json({ error: "Nicht angemeldet." }, 401);

  const body = await request.json();
  await env.STUNDEN_KV.put(`data:${username}`, JSON.stringify(body));
  return json({ ok: true });
}
