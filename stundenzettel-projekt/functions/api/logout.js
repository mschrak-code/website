function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.STUNDEN_KV) return json({ ok: true });

  const header = request.headers.get("Authorization") || "";
  const token = header.replace("Bearer ", "").trim();
  if (token) await env.STUNDEN_KV.delete(`session:${token}`);

  return json({ ok: true });
}
