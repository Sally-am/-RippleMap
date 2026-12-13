(() => {
  const tokenKey = 'ripplemap_supabase_access_token';
  const emailKey = 'ripplemap_supabase_email';
  const token = () => localStorage.getItem(tokenKey) || '';
  const panel = document.createElement('section');
  panel.id = 'supabasePanel';
  panel.hidden = true;
  panel.style.cssText = 'position:fixed;inset:0;background:#101d3588;z-index:20;display:grid;place-items:center;padding:20px';
  panel.style.display = 'none';
  panel.innerHTML = `<div style="background:white;border-radius:12px;padding:24px;width:min(460px,100%);box-shadow:0 20px 60px #101d3540"><div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font:700 18px Manrope,Arial">Optional Supabase sync</h2><button id="dbClose" class="btn">Close</button></div><p style="font-size:12px;color:#76859a;line-height:1.6">The fictional demo works without an account. Sign in to save this browser’s RippleMap action state to your private Supabase workspace. Estimates remain illustrative.</p><label for="dbEmail" style="display:block;font-size:11px;margin:12px 0 5px">Email</label><input id="dbEmail" type="email" autocomplete="email" style="width:100%;padding:10px;border:1px solid #e7ebf1;border-radius:7px"><label for="dbPassword" style="display:block;font-size:11px;margin:12px 0 5px">Password (8 characters minimum)</label><input id="dbPassword" type="password" autocomplete="current-password" style="width:100%;padding:10px;border:1px solid #e7ebf1;border-radius:7px"><div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button id="dbLogin" class="btn primary">Sign in</button><button id="dbSignup" class="btn">Create account</button><button id="dbSave" class="btn gold">Save this demo</button><button id="dbLoad" class="btn">Load saved demo</button><button id="dbLogout" class="btn">Sign out</button></div><p id="dbMessage" role="status" style="font-size:11px;line-height:1.5;color:#536278;margin-bottom:0">Checking server configuration…</p><p style="font-size:10px;color:#8995a4;margin-bottom:0">Saved workspace data is user-scoped by Supabase Row Level Security. The publishable key stays on the server; never use a service-role key in this demo.</p></div>`;
  document.body.append(panel);
  const open = document.createElement('button'); open.className = 'btn small'; open.textContent = 'Supabase sync'; open.type = 'button';
  const msg = (text, bad = false) => { panel.querySelector('#dbMessage').textContent = text; panel.querySelector('#dbMessage').style.color = bad ? '#b44e49' : '#536278'; };
  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token()) headers.Authorization = `Bearer ${token()}`;
    const response = await fetch(path, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && path === '/api/workspace') { localStorage.removeItem(tokenKey); throw new Error('Your session expired. Please sign in again.'); }
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  }
  async function auth(action) {
    const email = panel.querySelector('#dbEmail').value.trim();
    const password = panel.querySelector('#dbPassword').value;
    const result = await api(`/api/auth/${action}`, { method: 'POST', body: JSON.stringify({ email, password }) });
    if (result.confirmationRequired) return msg(result.message);
    localStorage.setItem(tokenKey, result.access_token); localStorage.setItem(emailKey, result.email);
    msg(`Signed in as ${result.email}. Database access is not confirmed until a save and load succeed.`);
  }
  open.onclick = async () => { panel.hidden = false; panel.style.display = 'grid'; const email = localStorage.getItem(emailKey); if (email) panel.querySelector('#dbEmail').value = email; try { const s = await api('/api/status'); msg(s.configured ? (email ? `Signed in as ${email}. Save/load to verify database read and write.` : 'Supabase is configured on the server. Sign in or create an account.') : 'Supabase is not configured. Demo mode remains available; create a .env file and apply the SQL migration to enable sync.'); } catch (e) { msg(`Local RippleMap server is unavailable: ${e.message}`, true); } };
  panel.querySelector('#dbClose').onclick = () => { panel.hidden = true; panel.style.display = 'none'; };
  panel.addEventListener('click', e => { if (e.target === panel) { panel.hidden = true; panel.style.display = 'none'; } });
  panel.querySelector('#dbLogin').onclick = async () => { try { await auth('login'); } catch (e) { msg(e.message, true); } };
  panel.querySelector('#dbSignup').onclick = async () => { try { await auth('signup'); } catch (e) { msg(e.message, true); } };
  panel.querySelector('#dbSave').onclick = async () => { try { if (!token()) throw new Error('Sign in first.'); const state = Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('ripplemap_') && k !== tokenKey && k !== emailKey).map(k => [k, localStorage.getItem(k)])); await api('/api/workspace', { method: 'PUT', body: JSON.stringify({ payload: { version: 1, savedAt: new Date().toISOString(), state } }) }); msg('Save succeeded. Now choose “Load saved demo” to verify a real database read.'); } catch (e) { msg(e.message, true); } };
  panel.querySelector('#dbLoad').onclick = async () => { try { if (!token()) throw new Error('Sign in first.'); const { payload } = await api('/api/workspace'); if (!payload) return msg('Database read succeeded; no saved workspace exists yet.'); for (const [k, v] of Object.entries(payload.state || {})) if (k.startsWith('ripplemap_') && k !== tokenKey && k !== emailKey) localStorage.setItem(k, v); msg('Database read succeeded. Reloading to apply the saved browser state.'); setTimeout(() => location.reload(), 700); } catch (e) { msg(e.message, true); } };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { panel.hidden = true; panel.style.display = 'none'; } });
  // Offer sync only when the RippleMap server is there (not on static hosting).
  api('/api/status').then(() => document.querySelector('.top-right')?.append(open)).catch(() => {});
  panel.querySelector('#dbLogout').onclick = () => { localStorage.removeItem(tokenKey); localStorage.removeItem(emailKey); msg('Signed out.'); };
})();
