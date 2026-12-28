/* ReliefCore Modular View Renderers
 * Clean Tailwind + CSS variable components tailored by RBAC role.
 */

window.ReliefCoreViews = (function () {
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const bdt = n => '৳' + Number(n || 0).toLocaleString('en-US');

  function badgeClass(level) {
    const k = String(level || '').toLowerCase();
    if (k === 'expired') return 'badge-expired';
    if (k === 'critical' || k === 'blocked') return 'badge-critical';
    if (k === 'high' || k === 'warning' || k === 'pending' || k === 'in transit') return 'badge-warning';
    if (k === 'safe' || k === 'verified' || k === 'delivered' || k === 'active' || k === 'low' || k === 'resolved') return 'badge-safe';
    if (k === 'moderate' || k === 'info' || k === 'standby') return 'badge-info';
    return 'badge-neutral';
  }

  function formatTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch {
      return iso;
    }
  }

  function icon(name, cls = 'w-4 h-4') {
    const map = {
      dashboard: '<path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"/>',
      alert: '<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
      home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z"/>',
      boxes: '<path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/>',
      truck: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
      users: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>',
      heart: '<path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>',
      warehouse: '<path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-6h6v6"/>',
      database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
      printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
      check: '<polyline points="20 6 9 17 4 12"/>',
      download: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
      refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/>',
      trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6m5 0V4a1 1 0 011-1h2a1 1 0 011 1v2"/>'
    };
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${map[name] || ''}</svg>`;
  }

  /* ================= DASHBOARD ================= */
  function dashboard(user) {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const m = db.getDashboardMetrics();
    const isDonor = Number(user.role_id) === 3;

    const myDonations = isDonor
      ? state.donations.filter(d => Number(d.donor_id) === Number(user.id))
      : state.donations;
    const myVerifiedCash = myDonations
      .filter(d => d.status === 'Verified' && d.type === 'Cash')
      .reduce((s, d) => s + Number(d.amount || 0), 0);

    const urgentShelters = [...state.shelters]
      .sort((a, b) => b.urgency_score - a.urgency_score)
      .slice(0, 4);

    const recentLogs = state.audit_logs.slice(0, 5);

    return `
      <div class="space-y-6">
        <!-- Honest Simulation Banner -->
        <div class="rc-card p-4 flex flex-wrap items-center justify-between gap-3 border-l-4" style="border-left-color: var(--rc-teal);">
          <div class="flex items-start gap-3">
            <div class="p-2 rounded-lg" style="background: var(--rc-teal-soft); color: var(--rc-teal);">${icon('shield', 'w-5 h-5')}</div>
            <div>
              <p class="text-sm font-semibold">Frontend-Only Interactive Command Center (localStorage Simulation)</p>
              <p class="text-xs rc-muted mt-0.5">All 17 relational tables and 4 DBMS trigger rules execute live in your browser. No PHP or MySQL server is required in this clean package.</p>
            </div>
          </div>
          ${!isDonor ? `
            <div class="flex flex-wrap gap-2">
              <button data-action="test-dup-aid" class="rc-btn rc-btn-danger text-xs py-1.5 px-3">Test BEN-1001 Duplicate Block</button>
              <button data-action="test-exp-batch" class="rc-btn rc-btn-ghost text-xs py-1.5 px-3">Test BCH-2025-99 Expiry Block</button>
            </div>
          ` : `
            <button data-action="open-new-donation" class="rc-btn rc-btn-primary text-xs py-2 px-3">${icon('plus', 'w-4 h-4')} New Donation</button>
          `}
        </div>

        <!-- KPI Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="rc-card p-5">
            <div class="flex items-center justify-between mb-3">
              <span class="text-xs font-semibold uppercase tracking-wide rc-muted">Active Disasters</span>
              <span class="p-2 rounded-lg bg-red-500/15 text-red-400">${icon('alert')}</span>
            </div>
            <div class="text-3xl font-extrabold">${m.activeDisasters}</div>
            <p class="text-xs rc-muted mt-1.5">${m.totalAffected.toLocaleString('en-US')} people affected across Bangladesh</p>
          </div>

          <div class="rc-card p-5">
            <div class="flex items-center justify-between mb-3">
              <span class="text-xs font-semibold uppercase tracking-wide rc-muted">${isDonor ? 'Your Verified Giving' : 'Verified Donations'}</span>
              <span class="p-2 rounded-lg" style="background: var(--rc-teal-soft); color: var(--rc-teal);">${icon('heart')}</span>
            </div>
            <div class="text-3xl font-extrabold">${bdt(isDonor ? myVerifiedCash : m.verifiedCash)}</div>
            <p class="text-xs rc-muted mt-1.5">${isDonor ? `${myDonations.length} contribution records` : `${m.pendingDonations} pending verification`}</p>
          </div>

          <div class="rc-card p-5">
            <div class="flex items-center justify-between mb-3">
              <span class="text-xs font-semibold uppercase tracking-wide rc-muted">Shelter Occupancy</span>
              <span class="p-2 rounded-lg bg-amber-500/15 text-amber-400">${icon('home')}</span>
            </div>
            <div class="text-3xl font-extrabold">${m.occupancyPct}%</div>
            <p class="text-xs rc-muted mt-1.5">${m.totalOccupancy.toLocaleString('en-US')} / ${m.totalCapacity.toLocaleString('en-US')} beds • ${m.criticalShelters} critical</p>
            <div class="rc-progress mt-2.5">
              <div class="rc-progress-fill" style="width:${Math.min(100, m.occupancyPct)}%; background:${m.occupancyPct >= 85 ? '#ef4444' : m.occupancyPct >= 70 ? '#f59e0b' : '#14b8a6'};"></div>
            </div>
          </div>

          <div class="rc-card p-5">
            <div class="flex items-center justify-between mb-3">
              <span class="text-xs font-semibold uppercase tracking-wide rc-muted">Tracked FEFO Batches</span>
              <span class="p-2 rounded-lg bg-sky-500/15 text-sky-400">${icon('boxes')}</span>
            </div>
            <div class="text-3xl font-extrabold">${m.fefo.total}</div>
            <p class="text-xs rc-muted mt-1.5">
              <span class="text-red-400 font-semibold">${m.fefo.Expired} Exp</span> •
              <span class="text-rose-400 font-semibold">${m.fefo.Critical} Crit</span> •
              <span class="text-amber-400 font-semibold">${m.fefo.Warning} Warn</span> •
              <span class="text-teal-400 font-semibold">${m.fefo.Safe} Safe</span>
            </p>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div class="rc-card p-5 xl:col-span-2">
            <div class="flex items-center justify-between mb-4">
              <div>
                <h3 class="text-sm font-bold">Shelter Occupancy vs Capacity</h3>
                <p class="text-xs rc-muted">Red bars mark Critical (≥85%) shelters requiring immediate relief dispatch.</p>
              </div>
              <button data-nav="shelters" class="rc-btn rc-btn-ghost text-xs py-1 px-2.5">View All</button>
            </div>
            <div class="h-64" data-chart-fallback><canvas id="chartShelters"></canvas></div>
          </div>

          <div class="rc-card p-5">
            <div class="mb-4">
              <h3 class="text-sm font-bold">FEFO Batch Expiry Health</h3>
              <p class="text-xs rc-muted">${m.fefo.total} lots sorted by remaining shelf life</p>
            </div>
            <div class="h-64" data-chart-fallback><canvas id="chartFefo"></canvas></div>
          </div>
        </div>

        <!-- Lower Grid -->
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div class="rc-card p-5">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-bold">Cash Donation Flow</h3>
              <button data-nav="donations" class="rc-btn rc-btn-ghost text-xs py-1 px-2.5">Receipts</button>
            </div>
            <div class="h-56" data-chart-fallback><canvas id="chartDonations"></canvas></div>
          </div>

          <div class="rc-card p-5">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-bold">Priority Shelters (Auto Urgency)</h3>
              <span class="rc-badge badge-critical">${m.criticalShelters} Critical</span>
            </div>
            <div class="space-y-3">
              ${urgentShelters.map(s => {
                const loc = db.findById('locations', s.location_id);
                return `
                  <div class="p-3 rounded-xl rc-panel">
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <span class="text-xs font-semibold truncate">${esc(s.name)}</span>
                      <span class="rc-badge ${badgeClass(s.urgency_level)}">${esc(s.urgency_level)} ${s.urgency_score}%</span>
                    </div>
                    <div class="flex items-center justify-between text-[11px] rc-muted mb-1.5">
                      <span>${loc ? esc(loc.district) : ''} • ${esc(s.code)}</span>
                      <span>${s.occupancy}/${s.capacity}</span>
                    </div>
                    <div class="rc-progress">
                      <div class="rc-progress-fill" style="width:${Math.min(100, s.urgency_score)}%; background:${s.urgency_level === 'Critical' ? '#ef4444' : s.urgency_level === 'High' ? '#f59e0b' : '#14b8a6'};"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="rc-card p-5">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-sm font-bold">Recent Audit Diary</h3>
              ${!isDonor ? `<button data-nav="audit" class="rc-btn rc-btn-ghost text-xs py-1 px-2.5">Open Logs</button>` : ''}
            </div>
            <div class="space-y-2.5">
              ${recentLogs.map(log => `
                <div class="p-2.5 rounded-xl rc-panel">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="rc-badge ${badgeClass(log.severity)} text-[10px]">${esc(log.action)}</span>
                    <span class="text-[10px] rc-muted">${formatTime(log.timestamp)}</span>
                  </div>
                  <p class="text-xs leading-snug">${esc(log.details)}</p>
                  ${log.trigger_name && log.trigger_name !== '—' ? `<p class="text-[10px] mt-1 font-mono" style="color:var(--rc-teal);">Rule: ${esc(log.trigger_name)}</p>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= DISASTERS ================= */
  function disasters(user, search = '') {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const canEdit = Number(user.role_id) !== 3;
    const q = search.trim().toLowerCase();
    const rows = state.disasters.filter(d => {
      const loc = db.findById('locations', d.location_id);
      return !q || d.title.toLowerCase().includes(q) || d.type.toLowerCase().includes(q) || (loc && loc.district.toLowerCase().includes(q));
    });

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Active & Historical Disasters</h2>
            <p class="text-xs rc-muted">Tracks floods, cyclones, and emergency alerts linked to the <code class="font-mono">locations</code> table.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="viewSearchInput" value="${esc(search)}" placeholder="Search disaster or district..." class="rc-input w-56 py-2">
            ${canEdit ? `<button data-action="open-new-disaster" class="rc-btn rc-btn-primary">${icon('plus')} Log Disaster</button>` : ''}
          </div>
        </div>

        <div class="rc-card p-1">
          <div class="rc-table-wrap border-0">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Disaster Event</th>
                  <th>District</th>
                  <th>Type</th>
                  <th>Severity</th>
                  <th>Affected</th>
                  <th>Status</th>
                  <th>Reported</th>
                  ${canEdit ? '<th>Actions</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${rows.map(d => {
                  const loc = db.findById('locations', d.location_id);
                  return `
                    <tr>
                      <td>
                        <div class="font-semibold">${esc(d.title)}</div>
                        <div class="text-xs rc-muted max-w-xs truncate">${esc(d.summary || '')}</div>
                      </td>
                      <td>${loc ? esc(loc.district) : '—'}</td>
                      <td><span class="rc-badge badge-info">${esc(d.type)}</span></td>
                      <td><span class="rc-badge ${badgeClass(d.severity)}">${esc(d.severity)}</span></td>
                      <td class="font-semibold">${Number(d.affected_people || 0).toLocaleString('en-US')}</td>
                      <td><span class="rc-badge ${d.status === 'Active' ? 'badge-warning' : 'badge-safe'}">${esc(d.status)}</span></td>
                      <td class="text-xs rc-muted">${esc(d.reported_date)}</td>
                      ${canEdit ? `
                        <td>
                          <div class="flex gap-1.5">
                            <button data-action="toggle-disaster-status" data-id="${d.id}" class="rc-btn rc-btn-ghost text-xs py-1 px-2">${d.status === 'Active' ? 'Mark Resolved' : 'Reopen'}</button>
                            ${Number(user.role_id) === 1 ? `<button data-action="delete-disaster" data-id="${d.id}" class="rc-btn rc-btn-danger text-xs py-1 px-2" title="Delete">${icon('trash', 'w-3.5 h-3.5')}</button>` : ''}
                          </div>
                        </td>
                      ` : ''}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= SHELTERS ================= */
  function shelters(user, search = '') {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const canEdit = Number(user.role_id) !== 3;
    const q = search.trim().toLowerCase();
    const rows = [...state.shelters]
      .sort((a, b) => b.urgency_score - a.urgency_score)
      .filter(s => {
        const loc = db.findById('locations', s.location_id);
        return !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || (loc && loc.district.toLowerCase().includes(q));
      });

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Smart Shelters & Urgency Scoring</h2>
            <p class="text-xs rc-muted">Adjusting occupancy triggers <code class="font-mono">trg_update_shelter_urgency</code> (Critical ≥85%, High ≥70%, Moderate ≥45%).</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="viewSearchInput" value="${esc(search)}" placeholder="Search shelter or code..." class="rc-input w-56 py-2">
            ${canEdit ? `<button data-action="open-new-shelter" class="rc-btn rc-btn-primary">${icon('plus')} Add Shelter</button>` : ''}
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          ${rows.map(s => {
            const loc = db.findById('locations', s.location_id);
            const dis = db.findById('disasters', s.disaster_id);
            const fill = s.urgency_level === 'Critical' ? '#ef4444' : s.urgency_level === 'High' ? '#f59e0b' : '#14b8a6';
            return `
              <div class="rc-card p-5 flex flex-col gap-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <p class="text-[11px] font-mono rc-muted">${esc(s.code)} • ${loc ? esc(loc.district) : ''}</p>
                    <h3 class="text-sm font-bold mt-0.5">${esc(s.name)}</h3>
                    <p class="text-xs rc-muted">${dis ? esc(dis.title) : '—'}</p>
                  </div>
                  <span class="rc-badge ${badgeClass(s.urgency_level)}">${esc(s.urgency_level)}</span>
                </div>

                <div>
                  <div class="flex justify-between text-xs mb-1">
                    <span class="font-semibold">${s.occupancy.toLocaleString('en-US')} / ${s.capacity.toLocaleString('en-US')} occupants</span>
                    <span class="font-bold">${s.urgency_score}%</span>
                  </div>
                  <div class="rc-progress">
                    <div class="rc-progress-fill" style="width:${Math.min(100, s.urgency_score)}%; background:${fill};"></div>
                  </div>
                </div>

                <div class="flex items-center justify-between text-xs rc-muted pt-1 border-t rc-divider">
                  <span>Water: <strong class="text-current">${esc(s.water_status || 'Moderate')}</strong></span>
                  <span>Contact: ${esc(s.contact || '—')}</span>
                </div>

                ${canEdit ? `
                  <div class="flex items-center gap-2 pt-1">
                    <button data-action="adjust-shelter" data-id="${s.id}" data-delta="-50" class="rc-btn rc-btn-ghost text-xs py-1.5 flex-1">-50</button>
                    <button data-action="adjust-shelter" data-id="${s.id}" data-delta="50" class="rc-btn rc-btn-ghost text-xs py-1.5 flex-1">+50</button>
                    <button data-action="adjust-shelter" data-id="${s.id}" data-delta="100" class="rc-btn rc-btn-primary text-xs py-1.5 flex-1">+100</button>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  /* ================= FEFO INVENTORY ================= */
  function inventory(user, search = '', filter = 'All') {
    const db = window.ReliefCoreDB;
    const canEdit = Number(user.role_id) !== 3;
    const fefo = db.getFefoSummary();
    const q = search.trim().toLowerCase();

    const rows = db.getSortedFefoBatches().filter(b => {
      const cls = db.classifyBatch(b);
      if (filter !== 'All' && cls.status !== filter) return false;
      const item = db.findById('items', b.item_id);
      const wh = db.findById('warehouses', b.warehouse_id);
      return !q ||
        b.batch_code.toLowerCase().includes(q) ||
        (item && item.name.toLowerCase().includes(q)) ||
        (wh && wh.name.toLowerCase().includes(q));
    });

    const tabs = ['All', 'Expired', 'Critical', 'Warning', 'Safe'];

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">FEFO Inventory Batches</h2>
            <p class="text-xs rc-muted">Automatically ordered <strong>First-Expired, First-Out</strong> so earliest safe relief stock leaves warehouses first.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="viewSearchInput" value="${esc(search)}" placeholder="Search batch, item, warehouse..." class="rc-input w-60 py-2">
            ${canEdit ? `<button data-action="open-new-batch" class="rc-btn rc-btn-primary">${icon('plus')} Add Batch</button>` : ''}
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          ${tabs.map(t => {
            const count = t === 'All' ? fefo.total : fefo[t];
            const active = filter === t;
            return `<button data-action="set-inv-filter" data-filter="${t}" class="rc-btn ${active ? 'rc-btn-primary' : 'rc-btn-ghost'} text-xs py-1.5 px-3">${t} (${count})</button>`;
          }).join('')}
        </div>

        <div class="rc-card p-1">
          <div class="rc-table-wrap border-0">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Batch Code</th>
                  <th>Relief Item</th>
                  <th>Warehouse</th>
                  <th>Remaining Qty</th>
                  <th>Expiry Date</th>
                  <th>Days Left</th>
                  <th>FEFO Status</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map(b => {
                  const item = db.findById('items', b.item_id);
                  const wh = db.findById('warehouses', b.warehouse_id);
                  const cls = db.classifyBatch(b);
                  return `
                    <tr>
                      <td class="font-mono font-bold text-xs">${esc(b.batch_code)}</td>
                      <td>
                        <div class="font-semibold">${item ? esc(item.name) : '—'}</div>
                        <div class="text-[11px] rc-muted">Received: ${esc(b.received_date)}</div>
                      </td>
                      <td class="text-xs">${wh ? esc(wh.name) : '—'}</td>
                      <td class="font-semibold">${Number(b.quantity).toLocaleString('en-US')} <span class="text-xs font-normal rc-muted">${item ? esc(item.unit) : ''}</span></td>
                      <td class="font-mono text-xs">${esc(b.expiry_date)}</td>
                      <td class="text-xs font-semibold ${cls.daysLeft < 0 ? 'text-red-400' : cls.daysLeft <= 7 ? 'text-rose-400' : cls.daysLeft <= 30 ? 'text-amber-400' : 'text-teal-400'}">
                        ${cls.daysLeft < 0 ? `${Math.abs(cls.daysLeft)}d expired` : `${cls.daysLeft}d left`}
                      </td>
                      <td><span class="rc-badge ${cls.badge}">${cls.status}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= DISPATCH ================= */
  function dispatch(user) {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const canEdit = Number(user.role_id) !== 3;

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Relief Dispatch & Expiry Guard</h2>
            <p class="text-xs rc-muted">Enforces <code class="font-mono">trg_check_batch_expiry_dispatch</code> — blocks expired batches like <code class="font-mono">BCH-2025-99</code> automatically.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${canEdit ? `
              <button data-action="test-exp-batch" class="rc-btn rc-btn-danger text-xs">Test Expired Block (BCH-2025-99)</button>
              <button data-action="open-new-dispatch" class="rc-btn rc-btn-primary">${icon('plus')} New FEFO Dispatch</button>
            ` : ''}
          </div>
        </div>

        <div class="rc-card p-1">
          <div class="rc-table-wrap border-0">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Dispatch Code</th>
                  <th>From Warehouse</th>
                  <th>Destination Shelter</th>
                  <th>Loaded Batch(es)</th>
                  <th>Vehicle</th>
                  <th>Date</th>
                  <th>Status</th>
                  ${canEdit ? '<th>Action</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${state.dispatches.map(dp => {
                  const wh = db.findById('warehouses', dp.warehouse_id);
                  const sh = db.findById('shelters', dp.shelter_id);
                  const items = state.dispatch_items.filter(di => Number(di.dispatch_id) === Number(dp.id));
                  return `
                    <tr>
                      <td class="font-mono font-bold text-xs">${esc(dp.dispatch_code)}</td>
                      <td class="text-xs">${wh ? esc(wh.name) : '—'}</td>
                      <td class="text-xs font-semibold">${sh ? esc(sh.name) : '—'}</td>
                      <td class="text-xs">
                        ${items.map(di => {
                          const b = db.findById('inventory_batches', di.batch_id);
                          const it = b ? db.findById('items', b.item_id) : null;
                          return `<div><span class="font-mono">${b ? esc(b.batch_code) : '?'}</span> • ${di.quantity} ${it ? esc(it.unit) : ''} ${it ? esc(it.name) : ''}</div>`;
                        }).join('')}
                      </td>
                      <td class="font-mono text-xs">${esc(dp.vehicle_no || '—')}</td>
                      <td class="text-xs rc-muted">${esc(dp.dispatch_date)}</td>
                      <td><span class="rc-badge ${badgeClass(dp.status)}">${esc(dp.status)}</span></td>
                      ${canEdit ? `
                        <td>
                          ${dp.status !== 'Delivered' ? `
                            <button data-action="advance-dispatch" data-id="${dp.id}" class="rc-btn rc-btn-ghost text-xs py-1 px-2.5">
                              ${dp.status === 'Pending' ? 'Mark In Transit' : 'Mark Delivered'}
                            </button>
                          ` : `<span class="text-xs rc-muted">Completed</span>`}
                        </td>
                      ` : ''}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= BENEFICIARIES & AID ================= */
  function beneficiaries(user, search = '') {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const canEdit = Number(user.role_id) !== 3;
    const q = search.trim().toLowerCase();

    const rows = state.beneficiaries.filter(b => {
      const sh = db.findById('shelters', b.shelter_id);
      return !q || b.code.toLowerCase().includes(q) || b.full_name.toLowerCase().includes(q) || (sh && sh.name.toLowerCase().includes(q));
    });

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Beneficiaries & 7-Day Duplicate-Aid Guard</h2>
            <p class="text-xs rc-muted">Prevents repeat family aid claims inside 7 days via <code class="font-mono">trg_prevent_duplicate_aid</code>.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <input id="viewSearchInput" value="${esc(search)}" placeholder="Search BEN code or name..." class="rc-input w-52 py-2">
            ${canEdit ? `
              <button data-action="test-dup-aid" class="rc-btn rc-btn-danger text-xs">Test BEN-1001 Block</button>
              <button data-action="open-new-beneficiary" class="rc-btn rc-btn-ghost text-xs">${icon('plus')} Register Family</button>
              <button data-action="open-new-aid" class="rc-btn rc-btn-primary text-xs">${icon('plus')} Record Aid</button>
            ` : ''}
          </div>
        </div>

        <div class="rc-card p-1">
          <div class="rc-table-wrap border-0">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Beneficiary Name</th>
                  <th>Shelter</th>
                  <th>Family</th>
                  <th>NID (Last 4)</th>
                  <th>Last Aid Status</th>
                  ${canEdit ? '<th>Quick Action</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${rows.map(ben => {
                  const sh = db.findById('shelters', ben.shelter_id);
                  const claims = state.aid_distributions
                    .filter(a => Number(a.beneficiary_id) === Number(ben.id))
                    .sort((a, b) => b.distributed_date.localeCompare(a.distributed_date));
                  const last = claims[0];
                  let aidBadge = '<span class="rc-badge badge-neutral">No claims yet</span>';
                  if (last) {
                    const it = db.findById('items', last.item_id);
                    const elapsed = Math.abs(db.daysBetween(last.distributed_date));
                    const blocked = elapsed < db.DUPLICATE_WINDOW_DAYS;
                    aidBadge = `<span class="rc-badge ${blocked ? 'badge-critical' : 'badge-safe'}">${it ? esc(it.name) : 'Aid'} • ${elapsed}d ago ${blocked ? '(Locked)' : '(Eligible)'}</span>`;
                  }
                  return `
                    <tr>
                      <td class="font-mono font-bold text-xs">${esc(ben.code)}</td>
                      <td class="font-semibold">${esc(ben.full_name)}<div class="text-[11px] font-normal rc-muted">${esc(ben.phone || '')}</div></td>
                      <td class="text-xs">${sh ? esc(sh.name) : '—'}</td>
                      <td class="text-xs font-semibold">${ben.family_size} members</td>
                      <td class="font-mono text-xs">•••• ${esc(ben.nid_last4)}</td>
                      <td>${aidBadge}</td>
                      ${canEdit ? `<td><button data-action="open-new-aid" data-ben-id="${ben.id}" class="rc-btn rc-btn-ghost text-xs py-1 px-2.5">Distribute</button></td>` : ''}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="rc-card p-5">
          <h3 class="text-sm font-bold mb-3">Recent Aid Distribution Ledger (<code class="font-mono text-xs">aid_distributions</code>)</h3>
          <div class="rc-table-wrap">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Beneficiary</th>
                  <th>Item</th>
                  <th>Batch</th>
                  <th>Qty</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                ${[...state.aid_distributions].reverse().map(a => {
                  const ben = db.findById('beneficiaries', a.beneficiary_id);
                  const it = db.findById('items', a.item_id);
                  const b = db.findById('inventory_batches', a.batch_id);
                  return `
                    <tr>
                      <td class="text-xs font-mono">${esc(a.distributed_date)}</td>
                      <td class="text-xs font-semibold">${ben ? `${esc(ben.full_name)} (${esc(ben.code)})` : '—'}</td>
                      <td class="text-xs">${it ? esc(it.name) : '—'}</td>
                      <td class="text-xs font-mono">${b ? esc(b.batch_code) : '—'}</td>
                      <td class="text-xs font-semibold">${a.quantity} ${it ? esc(it.unit) : ''}</td>
                      <td class="text-xs rc-muted">${esc(a.note || '—')}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= DONATIONS & RECEIPTS ================= */
  function donations(user) {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const isAdmin = Number(user.role_id) === 1;
    const isDonor = Number(user.role_id) === 3;
    const rows = isDonor
      ? state.donations.filter(d => Number(d.donor_id) === Number(user.id))
      : state.donations;
    const verifiedTotal = state.donations
      .filter(d => d.status === 'Verified' && d.type === 'Cash')
      .reduce((s, d) => s + Number(d.amount || 0), 0);

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Donations & Printable Receipts</h2>
            <p class="text-xs rc-muted">Admin verification triggers <code class="font-mono">trg_audit_donation_status</code> and auto-adds goods donations into FEFO stock. Verified total: <strong>${bdt(verifiedTotal)}</strong>.</p>
          </div>
          <button data-action="open-new-donation" class="rc-btn rc-btn-primary">${icon('plus')} Submit Donation</button>
        </div>

        <div class="rc-card p-1">
          <div class="rc-table-wrap border-0">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Receipt No</th>
                  <th>Donor</th>
                  <th>Type</th>
                  <th>Amount / Goods</th>
                  <th>Reference</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${[...rows].reverse().map(d => `
                  <tr>
                    <td class="font-mono font-bold text-xs">${esc(d.receipt_no)}</td>
                    <td class="text-xs font-semibold">${esc(d.donor_name)}</td>
                    <td><span class="rc-badge ${d.type === 'Cash' ? 'badge-info' : 'badge-neutral'}">${esc(d.type)}</span></td>
                    <td class="text-xs font-semibold">${d.type === 'Cash' ? bdt(d.amount) : esc(d.notes)}</td>
                    <td class="font-mono text-xs">${esc(d.payment_ref || '—')}</td>
                    <td class="text-xs rc-muted">${esc(d.donated_date)}</td>
                    <td><span class="rc-badge ${badgeClass(d.status)}">${esc(d.status)}</span></td>
                    <td>
                      <div class="flex gap-1.5">
                        ${isAdmin && d.status === 'Pending' ? `<button data-action="verify-donation" data-id="${d.id}" class="rc-btn rc-btn-primary text-xs py-1 px-2.5">${icon('check', 'w-3.5 h-3.5')} Verify</button>` : ''}
                        ${d.status === 'Verified' ? `<button data-action="print-receipt" data-id="${d.id}" class="rc-btn rc-btn-ghost text-xs py-1 px-2.5">${icon('printer', 'w-3.5 h-3.5')} Receipt</button>` : `<span class="text-xs rc-muted">Awaiting review</span>`}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= VOLUNTEERS & WAREHOUSES ================= */
  function fieldOps(user) {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const canEdit = Number(user.role_id) !== 3;

    return `
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Warehouses & Volunteer Network</h2>
            <p class="text-xs rc-muted">Regional storage hubs storing FEFO batches and active field responders.</p>
          </div>
          ${canEdit ? `<button data-action="open-new-volunteer" class="rc-btn rc-btn-primary">${icon('plus')} Add Volunteer</button>` : ''}
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${state.warehouses.map(wh => {
            const loc = db.findById('locations', wh.location_id);
            const batches = state.inventory_batches.filter(b => Number(b.warehouse_id) === Number(wh.id));
            const totalUnits = batches.reduce((s, b) => s + Number(b.quantity || 0), 0);
            return `
              <div class="rc-card p-5">
                <div class="flex items-start justify-between">
                  <div>
                    <p class="text-[11px] font-mono rc-muted">${esc(wh.code)} • ${loc ? esc(loc.district) : ''}</p>
                    <h3 class="text-sm font-bold mt-0.5">${esc(wh.name)}</h3>
                  </div>
                  <span class="p-2 rounded-lg" style="background:var(--rc-teal-soft); color:var(--rc-teal);">${icon('warehouse')}</span>
                </div>
                <div class="mt-4 space-y-1 text-xs">
                  <div class="flex justify-between"><span class="rc-muted">Active Batches:</span><strong>${batches.length}</strong></div>
                  <div class="flex justify-between"><span class="rc-muted">Stored Units:</span><strong>${totalUnits.toLocaleString('en-US')} / ${wh.capacity_units.toLocaleString('en-US')}</strong></div>
                  <div class="flex justify-between"><span class="rc-muted">Depot Lead:</span><strong>${esc(wh.manager)}</strong></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="rc-card p-1">
          <div class="p-4 border-b rc-divider">
            <h3 class="text-sm font-bold">Registered Field Volunteers (${state.volunteers.length})</h3>
          </div>
          <div class="rc-table-wrap border-0">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>District</th>
                  <th>Primary Skill</th>
                  <th>Phone</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${state.volunteers.map(v => {
                  const loc = db.findById('locations', v.location_id);
                  return `
                    <tr>
                      <td class="font-semibold">${esc(v.full_name)}</td>
                      <td class="text-xs">${loc ? esc(loc.district) : '—'}</td>
                      <td class="text-xs"><span class="rc-badge badge-info">${esc(v.skill)}</span></td>
                      <td class="font-mono text-xs">${esc(v.phone)}</td>
                      <td><span class="rc-badge ${badgeClass(v.status)}">${esc(v.status)}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= DATABASE EXPLORER (17 TABLES - ADMIN ONLY) ================= */
  function explorer(selectedTable = 'shelters') {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const metaList = window.ReliefCoreData.SCHEMA_META;
    const currentMeta = metaList.find(m => m.name === selectedTable) || metaList[0];
    const rows = state[currentMeta.name] || [];
    const cols = rows.length ? Object.keys(rows[0]) : [];

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">17-Table Schema Explorer (localStorage)</h2>
            <p class="text-xs rc-muted">Live browser preview of all 17 normalized relational tables, PK/FK constraints, and sample records.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button data-action="export-json" class="rc-btn rc-btn-ghost text-xs">${icon('download', 'w-3.5 h-3.5')} Export JSON</button>
            <button data-action="reset-demo-db" class="rc-btn rc-btn-danger text-xs">${icon('refresh', 'w-3.5 h-3.5')} Reset Demo Data</button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div class="rc-card p-3 space-y-1 max-h-[540px] overflow-y-auto">
            <p class="text-[11px] font-bold uppercase tracking-wider rc-muted px-2 pb-1">Tables (${metaList.length})</p>
            ${metaList.map((m, idx) => `
              <button data-action="select-db-table" data-table="${m.name}"
                class="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-mono transition ${m.name === currentMeta.name ? 'font-bold' : 'rc-muted hover:bg-white/5'}"
                style="${m.name === currentMeta.name ? 'background:var(--rc-teal-soft); color:var(--rc-teal);' : ''}">
                <span>${idx + 1}. ${m.name}</span>
                <span class="px-1.5 py-0.5 rounded bg-black/20 text-[10px]">${(state[m.name] || []).length}</span>
              </button>
            `).join('')}
          </div>

          <div class="rc-card p-4 lg:col-span-3 space-y-4">
            <div class="flex flex-wrap items-start justify-between gap-2 pb-3 border-b rc-divider">
              <div>
                <h3 class="text-base font-bold font-mono">${esc(currentMeta.name)}</h3>
                <p class="text-xs rc-muted mt-0.5">${esc(currentMeta.desc)}</p>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <span class="rc-badge badge-safe font-mono">PK: ${esc(currentMeta.pk)}</span>
                <span class="rc-badge badge-info font-mono">FK: ${esc(currentMeta.fk)}</span>
                <span class="rc-badge badge-neutral">${rows.length} rows</span>
              </div>
            </div>

            <div class="rc-table-wrap max-h-[430px] overflow-y-auto">
              ${rows.length ? `
                <table class="rc-table text-xs">
                  <thead>
                    <tr>${cols.map(c => `<th class="font-mono">${esc(c)}</th>`).join('')}</tr>
                  </thead>
                  <tbody>
                    ${rows.map(r => `
                      <tr>${cols.map(c => `<td class="font-mono text-[11px] max-w-[220px] truncate" title="${esc(r[c])}">${esc(r[c])}</td>`).join('')}</tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : '<div class="p-6 text-center text-xs rc-muted">Table is currently empty.</div>'}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ================= AUDIT LOGS & TRIGGER LAB ================= */
  function audit(filter = 'All') {
    const db = window.ReliefCoreDB;
    const state = db.getState();
    const rows = filter === 'All'
      ? state.audit_logs
      : state.audit_logs.filter(l => l.trigger_name === filter);

    const filters = [
      { id: 'All', label: 'All Events' },
      { id: 'trg_prevent_duplicate_aid', label: 'Duplicate-Aid Guard' },
      { id: 'trg_check_batch_expiry_dispatch', label: 'Expiry Guard' },
      { id: 'trg_update_shelter_urgency', label: 'Urgency Trigger' },
      { id: 'trg_audit_donation_status', label: 'Donation Audit' }
    ];

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold">Audit Logs & Trigger Simulator</h2>
            <p class="text-xs rc-muted">Permanent activity diary recording JS equivalents of all 4 planned MySQL triggers.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button data-action="test-dup-aid" class="rc-btn rc-btn-danger text-xs">Run Duplicate-Aid Test</button>
            <button data-action="test-exp-batch" class="rc-btn rc-btn-ghost text-xs">Run Expired-Batch Test</button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div class="rc-card p-3.5">
            <p class="font-mono text-[11px] font-bold" style="color:var(--rc-teal);">trg_prevent_duplicate_aid</p>
            <p class="text-xs rc-muted mt-1">Blocks repeat family aid claims inside 7 days (e.g., Abdul Karim / BEN-1001).</p>
          </div>
          <div class="rc-card p-3.5">
            <p class="font-mono text-[11px] font-bold" style="color:var(--rc-teal);">trg_check_batch_expiry_dispatch</p>
            <p class="text-xs rc-muted mt-1">Refuses expired stock shipments (e.g., BCH-2025-99) and over-dispatch.</p>
          </div>
          <div class="rc-card p-3.5">
            <p class="font-mono text-[11px] font-bold" style="color:var(--rc-teal);">trg_update_shelter_urgency</p>
            <p class="text-xs rc-muted mt-1">Recalculates occupancy % and promotes shelters ≥85% to Critical.</p>
          </div>
          <div class="rc-card p-3.5">
            <p class="font-mono text-[11px] font-bold" style="color:var(--rc-teal);">trg_audit_donation_status</p>
            <p class="text-xs rc-muted mt-1">Logs verified donations and automatically creates stock batches for goods.</p>
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          ${filters.map(f => `
            <button data-action="set-audit-filter" data-filter="${f.id}" class="rc-btn ${filter === f.id ? 'rc-btn-primary' : 'rc-btn-ghost'} text-xs py-1.5 px-3">${f.label}</button>
          `).join('')}
        </div>

        <div class="rc-card p-1">
          <div class="rc-table-wrap border-0">
            <table class="rc-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th>Trigger Rule</th>
                  <th>Actor</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map(l => `
                  <tr>
                    <td class="text-xs font-mono whitespace-nowrap rc-muted">${formatTime(l.timestamp)}</td>
                    <td><span class="rc-badge ${badgeClass(l.severity)}">${esc(l.action)}</span></td>
                    <td class="font-mono text-xs" style="color:var(--rc-teal);">${esc(l.trigger_name)}</td>
                    <td class="text-xs">${esc(l.actor)}</td>
                    <td class="text-xs">${esc(l.details)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  return {
    esc,
    bdt,
    icon,
    badgeClass,
    dashboard,
    disasters,
    shelters,
    inventory,
    dispatch,
    beneficiaries,
    donations,
    fieldOps,
    explorer,
    audit
  };
})();
