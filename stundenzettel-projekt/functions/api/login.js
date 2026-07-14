function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(salt + ":" + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    if (!env.STUNDEN_KV) {
      return json({ error: "KV-Speicher ist nicht verbunden. Bitte in den Pages-Einstellungen ein KV-Binding namens STUNDEN_KV hinzufügen." }, 500);
    }

    const body = await request.json();
    const username = (body.username || "").trim().toLowerCase();
    const password = body.password || "";

    const existingRaw = await env.STUNDEN_KV.get(`user:${username}`);
    if (!existingRaw) {
      return json({ error: "Benutzername oder Passwort falsch." }, 401);
    }

    const { salt, hash } = JSON.parse(existingRaw);
    const check = await hashPassword(password, salt);
    if (check !== hash) {
      return json({ error: "Benutzername oder Passwort falsch." }, 401);
    }

    const token = randomHex(32);
    await env.STUNDEN_KV.put(`session:${token}`, username, { expirationTtl: 60 * 60 * 24 * 30 });

    return json({ token, username });
  } catch (e) {
    return json({ error: "Fehler beim Login." }, 500);
  }
}
