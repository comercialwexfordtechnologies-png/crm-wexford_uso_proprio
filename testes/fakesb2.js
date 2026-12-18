// Cliente supabase-js simulado para testes: fala com o mini PostgREST local (RLS real no Postgres).
(function () {
  const DONO = "0b143e49-8fe3-475e-9dda-fa360ac67385";
  let ses = null, cb = null;
  function client(url) {
    const post = (p, b, role) => fetch(url + p, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (role || "anon") }, body: JSON.stringify(b) }).then(r => r.json());
    const role = () => ses ? ses.user.id : "anon";
    function from(table) {
      const st = { table, op: "select", cols: "*", filters: [], order: [], limit: null, val: null, single: 0, ret: false };
      const api = {
        select(c) { if (st.op === "select") st.cols = c || "*"; else st.ret = true; return api; },
        insert(v) { st.op = "insert"; st.val = v; return api; }, upsert(v) { st.op = "upsert"; st.val = v; return api; },
        update(v) { st.op = "update"; st.val = v; return api; }, delete() { st.op = "delete"; return api; },
        eq(c, v) { st.filters.push([c, "eq", v]); return api; }, is(c) { st.filters.push([c, "is", null]); return api; },
        in(c, v) { st.filters.push([c, "in", v]); return api; },
        order(c, o) { st.order.push([c, !o || o.ascending !== false]); return api; }, limit(n) { st.limit = n; return api; },
        single() { st.single = 1; return api; }, maybeSingle() { st.single = 2; return api; },
        then(ok, ko) {
          return post("/__q", { ...st, role: role() }).then(r => {
            if (r.error) return { data: null, error: r.error };
            if (st.single === 1) return r.data.length === 1 ? { data: r.data[0], error: null } : { data: null, error: { message: "JSON object requested, multiple (or no) rows returned" } };
            if (st.single === 2) return { data: r.data[0] || null, error: null };
            return { data: st.op === "select" || st.ret ? r.data : null, error: null };
          }).then(ok, ko);
        }
      };
      return api;
    }
    return {
      from,
      rpc(fn, args) { return fetch(url + "/rest/v1/rpc/" + fn, { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + role() }, body: JSON.stringify(args) }).then(async r => { const j = await r.json(); return r.ok ? { data: j, error: null } : { data: null, error: j }; }); },
      auth: {
        onAuthStateChange(f) { cb = f; }, async getSession() { return { data: { session: ses } }; },
        async signInWithPassword({ email, password }) { if (password !== "123") return { error: { message: "Invalid login credentials" } }; ses = { user: { id: DONO, email } }; setTimeout(() => cb("SIGNED_IN", ses), 10); return { error: null }; },
        async signOut() { ses = null; }, async resetPasswordForEmail() { return { error: null }; }, async updateUser() { return { error: null }; }
      }
    };
  }
  window.supabase = { createClient: url => client(url) };
})();
