
async function verifyAdmin(request, env) {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || !env.FIREBASE_API_KEY || !env.ADMIN_UID) return false;

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: {"content-type":"application/json"},
      body: JSON.stringify({idToken: token})
    }
  );
  if (!response.ok) return false;
  const data = await response.json();
  return data.users?.[0]?.localId === env.ADMIN_UID;
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "Authorization, Content-Type",
  "access-control-max-age": "86400"
};

export async function onRequest(context) {
  const {request, env} = context;
  if (request.method === "OPTIONS") return new Response(null, {status:204, headers:corsHeaders});
  if (request.method !== "GET") return new Response("Method not allowed", {status:405, headers:corsHeaders});
  if (!await verifyAdmin(request, env)) {
    return Response.json({error:"Não autorizado."},{status:401, headers:corsHeaders});
  }
  if (!env.DB) {
    return Response.json({error:"Banco de estatísticas não configurado."},{status:503, headers:corsHeaders});
  }

  const result = await env.DB.prepare(
    "SELECT slug, clicks FROM link_stats ORDER BY clicks DESC LIMIT 500"
  ).all();
  const rows = result.results || [];
  const total = rows.reduce((sum, row) => sum + Number(row.clicks || 0), 0);
  return Response.json({totalClicks:total, links:rows}, {
    headers: {...corsHeaders, "cache-control":"no-store"}
  });
}
