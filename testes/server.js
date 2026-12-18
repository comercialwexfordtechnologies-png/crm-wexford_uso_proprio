// Servidor de teste: arquivos do repositório + reescritas do vercel.json + um "mini PostgREST"
// que executa as consultas no Postgres 16 local com os papéis anon/authenticated (RLS real).
const http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = "/home/claude/crm-wexford_uso_proprio", PORT = 8765;
const lit = s => "'" + String(s).replace(/'/g, "''") + "'";
const ident = s => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error("ident " + s); return s; };
function psql(sql, role) {
  let pre = role && role !== "anon" ? "set role authenticated; set request.jwt.claim.sub = " + lit(role) + ";" : "set role anon; set request.jwt.claim.sub = '';";
  pre += "set request.headers = '{}';";
  return execFileSync("psql", ["-h", "/tmp", "-p", "5433", "-U", "postgres", "-d", "t", "-qtAX", "-v", "ON_ERROR_STOP=1", "-c", pre + sql], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
const ARRAY_PARAMS = new Set(["p_campos"]);
function valSql(k, v) {
  if (v === null || v === undefined) return "NULL";
  if (ARRAY_PARAMS.has(k)) return "array[" + v.map(lit).join(",") + "]::text[]";
  if (typeof v === "object") return lit(JSON.stringify(v)) + "::jsonb";
  if (typeof v === "number") return String(v);
  return lit(v);
}
function where(f) { return f && f.length ? " where " + f.map(([c, op, v]) => op === "is" ? ident(c) + " is null" : op === "in" ? ident(c) + "::text = any(array[" + v.map(lit).join(",") + "])" : ident(c) + "::text = " + lit(v)).join(" and ") : ""; }
function query(b) {
  const t = "public." + ident(b.table), w = where(b.filters), rows = "coalesce(json_agg(r),'[]'::json)";
  let sql;
  if (b.op === "select") sql = "select " + rows + " from (select " + (b.cols && b.cols !== "*" ? b.cols.split(",").map(c => ident(c.trim())).join(",") : "*") + " from " + t + w + (b.order && b.order.length ? " order by " + b.order.map(([c, a]) => ident(c) + (a ? " asc" : " desc")).join(",") : "") + (b.limit ? " limit " + (+b.limit) : "") + ") r";
  else if (b.op === "insert" || b.op === "upsert") {
    const arr = Array.isArray(b.val) ? b.val : [b.val], ks = Object.keys(arr[0]).map(ident);
    const pk = b.table === "crm_configuracoes" ? "user_id" : "id";
    sql = "with r as (insert into " + t + " (" + ks.join(",") + ") select " + ks.join(",") + " from json_populate_recordset(null::" + t + ", " + lit(JSON.stringify(arr)) + ")" + (b.op === "upsert" ? " on conflict (" + pk + ") do update set " + ks.filter(k => k !== pk).map(k => k + " = excluded." + k).join(",") : "") + " returning *) select " + rows + " from r";
  } else if (b.op === "update") {
    const ks = Object.keys(b.val).map(ident);
    sql = "with r as (update " + t + " set " + ks.map(k => k + " = s." + k).join(",") + " from json_populate_record(null::" + t + ", " + lit(JSON.stringify(b.val)) + ") s" + (w ? w.replace(/ where /, " where ").replace(/(\b[a-z_]+)(::text = | is null)/g, t + ".$1$2") : "") + " returning " + t + ".*) select " + rows + " from r";
  } else if (b.op === "delete") sql = "with r as (delete from " + t + w + " returning *) select " + rows + " from r";
  return JSON.parse(psql(sql, b.role) || "[]");
}
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webp": "image/webp", ".json": "application/json", ".css": "text/css", ".png": "image/png" };
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  let body = "";
  req.on("data", c => body += c);
  req.on("end", () => {
    try {
      if (req.method === "POST" && u.pathname.startsWith("/rest/v1/rpc/")) {
        const fn = ident(u.pathname.split("/").pop()), args = JSON.parse(body || "{}");
        const role = (req.headers.authorization || "").replace("Bearer ", "");
        const sql = "select to_json(public." + fn + "(" + Object.entries(args).map(([k, v]) => ident(k) + " => " + valSql(k, v)).join(", ") + "))";
        let out;
        try { out = psql(sql, /^[0-9a-f-]{36}$/.test(role) ? role : "anon"); res.writeHead(200, { "Content-Type": "application/json" }); res.end(out); }
        catch (e) { res.writeHead(400, { "Content-Type": "application/json" }); res.end(JSON.stringify({ message: String(e.stderr).split("\n")[0] })); }
        return;
      }
      if (req.method === "POST" && u.pathname === "/__q") {
        const b = JSON.parse(body);
        try { const data = query(b); res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ data, error: null })); }
        catch (e) { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ data: null, error: { message: String(e.stderr || e.message).split("\n")[0] } })); }
        return;
      }
      let p = u.pathname;
      if (/^\/briefing(\/[^/]*)?$/.test(p)) p = "/briefing.html";
      if (p === "/") p = "/index.html";
      if (p === "/config.js") { res.writeHead(200, { "Content-Type": MIME[".js"] }); res.end('window.WX_CONFIG={supabaseUrl:"http://localhost:' + PORT + '",supabaseKey:"chave-publica-teste"};'); return; }
      const f = path.join(ROOT, path.normalize(p));
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end("404"); return; }
      const h = { "Content-Type": MIME[path.extname(f)] || "application/octet-stream" };
      if (p === "/briefing.html") Object.assign(h, { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" });
      res.writeHead(200, h); res.end(fs.readFileSync(f));
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
}).listen(PORT, () => console.log("ok " + PORT));
