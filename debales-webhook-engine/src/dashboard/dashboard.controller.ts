import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';

@Controller('dashboard')
export class DashboardController {

  // GET /dashboard — main UI page
  @Get()
  async getDashboard(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/html');
    res.send(this.renderHTML());
  }

  private renderHTML(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Debales Webhook Engine</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; }
    header { background: #1e293b; padding: 20px 40px; border-bottom: 1px solid #334155; display: flex; align-items: center; gap: 16px; }
    header h1 { font-size: 22px; font-weight: 700; color: #f8fafc; }
    header span { background: #3b82f6; color: white; font-size: 11px; padding: 3px 8px; border-radius: 20px; }
    .container { max-width: 1200px; margin: 0 auto; padding: 30px 40px; }
    .setup { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 24px; margin-bottom: 28px; }
    .setup h2 { font-size: 16px; font-weight: 600; margin-bottom: 16px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; font-size: 12px; }
    .row { display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
    input, select { background: #0f172a; border: 1px solid #475569; color: #e2e8f0; padding: 10px 14px; border-radius: 8px; font-size: 14px; flex: 1; min-width: 160px; }
    button { background: #3b82f6; color: white; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 600; white-space: nowrap; }
    button:hover { background: #2563eb; }
    button.danger { background: #ef4444; }
    button.danger:hover { background: #dc2626; }
    button.success { background: #22c55e; }
    button.small { padding: 6px 12px; font-size: 12px; }
    .tenant-bar { background: #1e293b; border: 1px solid #475569; border-radius: 8px; padding: 12px 16px; margin-bottom: 28px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .tenant-bar label { font-size: 13px; color: #94a3b8; }
    .section { background: #1e293b; border: 1px solid #334155; border-radius: 12px; margin-bottom: 24px; overflow: hidden; }
    .section-header { padding: 16px 24px; border-bottom: 1px solid #334155; display: flex; justify-content: space-between; align-items: center; }
    .section-header h2 { font-size: 15px; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; }
    th { padding: 12px 24px; text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #334155; }
    td { padding: 14px 24px; font-size: 13px; border-bottom: 1px solid #1e293b; vertical-align: middle; }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: #0f172a33; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
    .badge.completed { background: #166534; color: #86efac; }
    .badge.failed { background: #7f1d1d; color: #fca5a5; }
    .badge.processing { background: #1e3a5f; color: #93c5fd; }
    .badge.queued { background: #3f3f46; color: #a1a1aa; }
    .badge.received { background: #3f3f46; color: #a1a1aa; }
    .code { font-family: monospace; font-size: 12px; background: #0f172a; padding: 3px 8px; border-radius: 4px; color: #a5f3fc; }
    .empty { padding: 40px; text-align: center; color: #475569; }
    #toast { position: fixed; top: 24px; right: 24px; background: #22c55e; color: white; padding: 12px 20px; border-radius: 8px; display: none; font-weight: 600; z-index: 999; }
    #toast.error { background: #ef4444; }
    .error-text { color: #fca5a5; font-size: 12px; max-width: 300px; }
  </style>
</head>
<body>
  <header>
    <h1>⚡ Debales Webhook Engine</h1>
    <span>LIVE</span>
  </header>

  <div id="toast"></div>

  <div class="container">

    <!-- Tenant Selector -->
    <div class="tenant-bar">
      <label>Active Tenant:</label>
      <select id="tenantSelect" onchange="onTenantChange()">
        <option value="">— select a tenant —</option>
      </select>
      <input id="newTenantName" placeholder="New tenant name..." style="max-width:200px" />
      <button onclick="createTenant()">+ Create Tenant</button>
      <span id="tenantId" class="code" style="font-size:11px"></span>
    </div>

    <!-- Send Webhook -->
    <div class="setup">
      <h2>🔥 Send Test Webhook</h2>
      <div class="row">
        <input id="source" placeholder="Source (e.g. shopify)" value="shopify" />
        <input id="eventType" placeholder="Event Type (e.g. order.created)" value="order.created" />
      </div>
      <div class="row">
        <input id="payload" placeholder='Payload JSON e.g. {"total_price": 600, "customer": "John"}' value='{"total_price": 600, "customer": "John Doe", "item": "Laptop"}' style="flex:3" />
        <button onclick="sendWebhook()">Send Webhook →</button>
      </div>
    </div>

    <!-- Create Rule -->
    <div class="setup">
      <h2>📋 Create Automation Rule</h2>
      <div class="row">
        <input id="ruleName" placeholder="Rule name (e.g. Big Order Alert)" value="Big Order Alert" />
        <input id="ruleSource" placeholder="Source" value="shopify" />
        <input id="ruleEventType" placeholder="Event type" value="order.created" />
      </div>
      <div class="row">
        <input id="ruleCondField" placeholder="Condition field (e.g. total_price)" value="total_price" />
        <select id="ruleCondOp">
          <option value="gt">greater than (&gt;)</option>
          <option value="lt">less than (&lt;)</option>
          <option value="eq">equals</option>
          <option value="contains">contains</option>
        </select>
        <input id="ruleCondVal" placeholder="Value (e.g. 500)" value="500" />
      </div>
      <div class="row">
        <select id="actionType">
          <option value="slack_notify">slack_notify</option>
          <option value="webhook_call">webhook_call</option>
        </select>
        <input id="actionConfig" placeholder='Action config JSON e.g. {"message":"Big order!","channel":"#sales"}' value='{"message":"Big order received!","channel":"#sales","simulateFailure":false}' style="flex:3" />
        <button onclick="createRule()">+ Add Rule</button>
      </div>
    </div>

    <!-- Events Table -->
    <div class="section">
      <div class="section-header">
        <h2>📨 Received Events</h2>
        <button class="small" onclick="loadAll()">↻ Refresh</button>
      </div>
      <table>
        <thead><tr><th>Time</th><th>Source</th><th>Event Type</th><th>Status</th><th>Idempotency Key</th></tr></thead>
        <tbody id="eventsTable"><tr><td colspan="5" class="empty">No events yet</td></tr></tbody>
      </table>
    </div>

    <!-- Rules Table -->
    <div class="section">
      <div class="section-header"><h2>⚙️ Automation Rules</h2></div>
      <table>
        <thead><tr><th>Name</th><th>Source</th><th>Event Type</th><th>Conditions</th><th>Actions</th><th></th></tr></thead>
        <tbody id="rulesTable"><tr><td colspan="6" class="empty">No rules yet</td></tr></tbody>
      </table>
    </div>

    <!-- Jobs Table -->
    <div class="section">
      <div class="section-header"><h2>📊 Job Logs</h2></div>
      <table>
        <thead><tr><th>Time</th><th>Rule</th><th>Status</th><th>Attempts</th><th>Error</th><th>Action</th></tr></thead>
        <tbody id="jobsTable"><tr><td colspan="6" class="empty">No jobs yet</td></tr></tbody>
      </table>
    </div>

  </div>

<script>
let currentTenantId = '';

function toast(msg, isError = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = isError ? 'error' : '';
  t.style.display = 'block';
  setTimeout(() => t.style.display = 'none', 3000);
}

async function api(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || res.statusText);
  }
  return res.json();
}

async function loadTenants() {
  const tenants = await api('/tenants');
  const sel = document.getElementById('tenantSelect');
  const cur = sel.value;
  sel.innerHTML = '<option value="">— select a tenant —</option>';
  tenants.forEach(t => {
    const o = document.createElement('option');
    o.value = t._id; o.textContent = t.name;
    sel.appendChild(o);
  });
  if (cur) sel.value = cur;
}

async function createTenant() {
  const name = document.getElementById('newTenantName').value.trim();
  if (!name) return toast('Enter a tenant name', true);
  try {
    const t = await api('/tenants', 'POST', { name });
    toast('Tenant created: ' + t.name);
    document.getElementById('newTenantName').value = '';
    await loadTenants();
    document.getElementById('tenantSelect').value = t._id;
    onTenantChange();
  } catch(e) { toast(e.message, true); }
}

function onTenantChange() {
  currentTenantId = document.getElementById('tenantSelect').value;
  document.getElementById('tenantId').textContent = currentTenantId ? 'ID: ' + currentTenantId : '';
  if (currentTenantId) loadAll();
}

async function loadAll() {
  if (!currentTenantId) return;
  loadEvents(); loadRules(); loadJobs();
}

async function loadEvents() {
  try {
    const events = await api('/webhooks/' + currentTenantId + '/events');
    const tb = document.getElementById('eventsTable');
    if (!events.length) { tb.innerHTML = '<tr><td colspan="5" class="empty">No events yet</td></tr>'; return; }
    tb.innerHTML = events.map(e => \`
      <tr>
        <td>\${new Date(e.createdAt).toLocaleTimeString()}</td>
        <td><span class="code">\${e.source}</span></td>
        <td><span class="code">\${e.eventType}</span></td>
        <td><span class="badge \${e.status}">\${e.status}</span></td>
        <td><span class="code" title="\${e.idempotencyKey}">\${e.idempotencyKey.slice(0,16)}...</span></td>
      </tr>
    \`).join('');
  } catch(e) { console.error(e); }
}

async function loadRules() {
  try {
    const rules = await api('/tenants/' + currentTenantId + '/rules');
    const tb = document.getElementById('rulesTable');
    if (!rules.length) { tb.innerHTML = '<tr><td colspan="6" class="empty">No rules yet</td></tr>'; return; }
    tb.innerHTML = rules.map(r => \`
      <tr>
        <td><strong>\${r.name}</strong></td>
        <td><span class="code">\${r.source}</span></td>
        <td><span class="code">\${r.eventType}</span></td>
        <td>\${r.conditions.map(c => \`\${c.field} \${c.operator} \${c.value}\`).join(', ') || 'Always'}</td>
        <td>\${r.actions.map(a => \`<span class="code">\${a.type}</span>\`).join(', ')}</td>
        <td><button class="small danger" onclick="deleteRule('\${r._id}')">Delete</button></td>
      </tr>
    \`).join('');
  } catch(e) { console.error(e); }
}

async function loadJobs() {
  try {
    const jobs = await api('/tenants/' + currentTenantId + '/jobs');
    const tb = document.getElementById('jobsTable');
    if (!jobs.length) { tb.innerHTML = '<tr><td colspan="6" class="empty">No jobs yet</td></tr>'; return; }
    tb.innerHTML = jobs.map(j => \`
      <tr>
        <td>\${new Date(j.createdAt).toLocaleTimeString()}</td>
        <td><span class="code">\${j.ruleId?.name || j.ruleId?._id || '—'}</span></td>
        <td><span class="badge \${j.status}">\${j.status}</span></td>
        <td>\${j.attempts}</td>
        <td class="error-text">\${j.error || '—'}</td>
        <td>\${j.status === 'failed' ? \`<button class="small success" onclick="replayJob('\${j._id}')">↺ Replay</button>\` : '—'}</td>
      </tr>
    \`).join('');
  } catch(e) { console.error(e); }
}

async function sendWebhook() {
  if (!currentTenantId) return toast('Select a tenant first', true);
  const source = document.getElementById('source').value;
  const eventType = document.getElementById('eventType').value;
  let payload;
  try { payload = JSON.parse(document.getElementById('payload').value); }
  catch(e) { return toast('Invalid JSON payload', true); }
  try {
    const r = await api('/webhooks/' + currentTenantId + '/ingest', 'POST', payload, {
      'x-source': source, 'x-event-type': eventType
    });
    toast('Webhook accepted! Event ID: ' + r.eventId);
    setTimeout(loadAll, 1500);
  } catch(e) { toast(e.message, true); }
}

async function createRule() {
  if (!currentTenantId) return toast('Select a tenant first', true);
  let actionConfig;
  try { actionConfig = JSON.parse(document.getElementById('actionConfig').value); }
  catch(e) { return toast('Invalid action config JSON', true); }
  try {
    await api('/tenants/' + currentTenantId + '/rules', 'POST', {
      name: document.getElementById('ruleName').value,
      source: document.getElementById('ruleSource').value,
      eventType: document.getElementById('ruleEventType').value,
      conditions: [{
        field: document.getElementById('ruleCondField').value,
        operator: document.getElementById('ruleCondOp').value,
        value: document.getElementById('ruleCondVal').value,
      }],
      actions: [{ type: document.getElementById('actionType').value, config: actionConfig }],
    });
    toast('Rule created!');
    loadRules();
  } catch(e) { toast(e.message, true); }
}

async function deleteRule(ruleId) {
  try {
    await api('/tenants/' + currentTenantId + '/rules/' + ruleId, 'DELETE');
    toast('Rule deleted');
    loadRules();
  } catch(e) { toast(e.message, true); }
}

async function replayJob(jobLogId) {
  try {
    await api('/tenants/' + currentTenantId + '/jobs/' + jobLogId + '/replay', 'POST');
    toast('Job replayed!');
    setTimeout(loadAll, 1500);
  } catch(e) { toast(e.message, true); }
}

// Custom api that supports extra headers
const origApi = api;
window.api = async function(path, method = 'GET', body = null, extraHeaders = {}) {
  const opts = { method, headers: { 'Content-Type': 'application/json', ...extraHeaders } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || res.statusText);
  }
  return res.json();
}

// Auto-refresh every 5 seconds
setInterval(() => { if (currentTenantId) loadAll(); }, 5000);
loadTenants();
</script>
</body>
</html>`;
  }
}
