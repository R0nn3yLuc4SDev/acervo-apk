
const FIRESTORE_BASE = "https://firestore.googleapis.com/v1";

function fieldValue(value) {
  if (!value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("timestampValue" in value) return value.timestampValue;
  if ("nullValue" in value) return null;
  return null;
}

function decodeDocument(doc) {
  const out = {};
  for (const [key, value] of Object.entries(doc.fields || {})) out[key] = fieldValue(value);
  return out;
}

async function firestoreGet(projectId, apiKey, path) {
  const url = `${FIRESTORE_BASE}/projects/${projectId}/databases/(default)/documents/${path}?key=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) return null;
  return decodeDocument(await response.json());
}

function validDestination(raw) {
  try {
    const url = new URL(raw);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function adSlot(code, label) {
  if (!code || !String(code).trim()) return "";
  // Ad codes are supplied only by the site owner through the protected admin panel.
  return `<section class="ad-slot"><div class="ad-label">${label}</div><div class="ad-content" data-ad-code="${encodeURIComponent(code)}"></div></section>`;
}

function pageHtml({ title, seconds, topAd, middleAd, bottomAd, destination }) {
  const safeTitle = escapeHtml(title || "Seu link está quase pronto");
  const safeDestination = escapeHtml(destination);
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#071426"><title>${safeTitle} — Acervo APK</title>
<style>
:root{color-scheme:dark;--bg:#071426;--panel:#10233c;--blue:#1677ff;--muted:#a7bad2}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(circle at 50% 0,#123765 0,#071426 50%);font-family:Inter,system-ui,Arial,sans-serif;color:#f5f8ff;padding:24px 14px;display:flex;justify-content:center}
main{width:min(760px,100%);display:flex;flex-direction:column;gap:18px}.brand{text-align:center;font-weight:900;letter-spacing:.12em;color:#8bc5ff;font-size:13px}
.card{background:rgba(16,35,60,.94);border:1px solid #244364;border-radius:20px;padding:26px;box-shadow:0 18px 60px #0005;text-align:center}
h1{font-size:clamp(24px,5vw,34px);margin:0 0 8px}.muted{color:var(--muted);line-height:1.6}
.timer{font-size:64px;font-weight:900;line-height:1.1;color:#70b8ff;margin:18px 0 4px;font-variant-numeric:tabular-nums}
.progress{height:8px;background:#263d59;border-radius:99px;overflow:hidden;margin:18px 0}.bar{height:100%;width:0;background:linear-gradient(90deg,#1677ff,#55b4ff);transition:width .2s linear}
button{border:0;border-radius:12px;padding:15px 24px;background:#1677ff;color:white;font-size:16px;font-weight:800;cursor:pointer;width:100%;max-width:340px}
button:disabled{background:#42546c;color:#aab8c8;cursor:not-allowed}.ad-slot{background:rgba(16,35,60,.8);border:1px dashed #355577;border-radius:14px;padding:12px;min-height:90px;text-align:center}
.ad-label{font-size:10px;letter-spacing:.13em;color:#89a7c8;margin-bottom:8px}.ad-content{display:flex;justify-content:center;align-items:center;overflow:hidden;min-height:50px}
footer{text-align:center;color:#718aa8;font-size:12px}
</style></head><body><main>
<div class="brand">ACERVO APK</div>
${adSlot(topAd, "PUBLICIDADE")}
<section class="card">
<h1>${safeTitle}</h1><p class="muted">Aguarde a contagem para liberar seu link.</p>
<div class="timer" id="timer">${seconds}</div><div class="muted" id="status">SEGUNDOS RESTANTES</div>
<div class="progress"><div class="bar" id="bar"></div></div>
${adSlot(middleAd, "PUBLICIDADE")}
<p class="muted">O botão será liberado automaticamente ao final da contagem.</p>
<button id="continue" disabled>AGUARDE...</button>
</section>
${adSlot(bottomAd, "PUBLICIDADE")}
<footer>Acervo APK · Acesse somente conteúdos em que você confia.</footer>
</main>
<script>
const adCodes = ${JSON.stringify([topAd || "", middleAd || "", bottomAd || ""])};
function mountAd(container, code){
  if(!code) return;
  const template=document.createElement("template"); template.innerHTML=code;
  function append(parent,node){
    if(node.nodeType===Node.ELEMENT_NODE && node.tagName==="SCRIPT"){
      const s=document.createElement("script");
      for(const a of node.attributes) s.setAttribute(a.name,a.value);
      s.text=node.textContent; parent.appendChild(s);
    } else {
      const clone=node.cloneNode(false); parent.appendChild(clone);
      for(const child of [...node.childNodes]) append(clone,child);
    }
  }
  for(const node of [...template.content.childNodes]) append(container,node);
}
document.querySelectorAll(".ad-content").forEach((el,i)=>mountAd(el,adCodes[i]));
let remaining=${seconds}; const total=Math.max(1,remaining);
const timer=document.getElementById("timer"),bar=document.getElementById("bar"),btn=document.getElementById("continue"),status=document.getElementById("status");
const tick=()=>{timer.textContent=remaining;bar.style.width=((total-remaining)/total*100)+"%";if(remaining<=0){clearInterval(interval);btn.disabled=false;btn.textContent="CONTINUAR";status.textContent="LINK LIBERADO";return;}remaining--;};
tick();const interval=setInterval(tick,1000);
btn.addEventListener("click",()=>{if(!btn.disabled)location.href=${JSON.stringify(destination)};});
</script></body></html>`;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", {status:405});
  const slug = String(params.slug || "").toLowerCase();
  if (!/^[a-z0-9_-]{3,40}$/.test(slug)) return new Response("Link inválido.", {status:404});
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_API_KEY || !env.DB) {
    return new Response("Configuração do serviço incompleta.", {status:503});
  }

  const [link, settings] = await Promise.all([
    firestoreGet(env.FIREBASE_PROJECT_ID, env.FIREBASE_API_KEY, `links/${encodeURIComponent(slug)}`),
    firestoreGet(env.FIREBASE_PROJECT_ID, env.FIREBASE_API_KEY, "settings/public")
  ]);

  if (!link || link.active !== true) return new Response("Este link não existe ou está desativado.", {status:404});
  const destination = validDestination(link.destination);
  if (!destination) return new Response("Destino inválido.", {status:400});

  // D1 uses an atomic upsert, avoiding lost increments under concurrent clicks.
  try {
    await env.DB.prepare(
      "INSERT INTO link_stats (slug, clicks) VALUES (?, 1) ON CONFLICT(slug) DO UPDATE SET clicks = clicks + 1"
    ).bind(slug).run();
  } catch (error) {
    // The waiting page can still work if analytics storage is temporarily unavailable.
  }

  const seconds = Math.min(60, Math.max(0, Number(settings?.countdownSeconds ?? 10)));
  const html = pageHtml({
    title: link.title || "Seu link está quase pronto",
    seconds,
    topAd: settings?.topAdCode || "",
    middleAd: settings?.middleAdCode || "",
    bottomAd: settings?.bottomAdCode || "",
    destination
  });
  return new Response(request.method === "HEAD" ? null : html, {
    headers: {
      "content-type":"text/html; charset=utf-8",
      "cache-control":"no-store",
      "x-content-type-options":"nosniff",
      "referrer-policy":"strict-origin-when-cross-origin"
    }
  });
}
