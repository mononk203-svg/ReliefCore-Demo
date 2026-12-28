/* ReliefCore Main Application Controller
 * Handles Auth, Role-Based Access Control (RBAC), Dark/Light Theme, Modals, CRUD & Print Certificates
 */

(function () {
  const db = window.ReliefCoreDB;
  const views = window.ReliefCoreViews;
  const charts = window.ReliefCoreCharts;
  const esc = views.esc;

  let currentUser = db.getSessionUser();
  let currentRoute = 'dashboard';
  let viewState = {
    search: '',
    invFilter: 'All',
    auditFilter: 'All',
    dbTable: 'shelters'
  };

  /* ---- Role Navigation Matrix ---- */
  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Command Center', icon: 'dashboard', roles: [1, 2, 3] },
    { id: 'disasters', label: 'Disasters', icon: 'alert', roles: [1, 2, 3] },
    { id: 'shelters', label: 'Shelters & Urgency', icon: 'home', roles: [1, 2, 3] },
    { id: 'inventory', label: 'FEFO Inventory', icon: 'boxes', roles: [1, 2] },
    { id: 'dispatch', label: 'Dispatch & Tracking', icon: 'truck', roles: [1, 2] },
    { id: 'beneficiaries', label: 'Beneficiaries & Aid', icon: 'users', roles: [1, 2] },
    { id: 'donations', label: 'Donations & Receipts', icon: 'heart', roles: [1, 2, 3] },
    { id: 'fieldops', label: 'Warehouses & Team', icon: 'warehouse', roles: [1, 2] },
    { id: 'audit', label: 'Audit Logs & Triggers', icon: 'shield', roles: [1, 2] },
    { id: 'explorer', label: '17-Table Explorer', icon: 'database', roles: [1] }
  ];

  /* ---- Theme ---- */
  function applyTheme(theme) {
    if (theme === 'light') document.documentElement.classList.add('light');
    else document.documentElement.classList.remove('light');
    db.setTheme(theme);
    document.querySelectorAll('[data-theme-label]').forEach(el => {
      el.textContent = theme === 'light' ? 'Dark Mode' : 'Light Mode';
    });
    if (currentUser && currentRoute === 'dashboard') {
      charts.renderDashboardCharts();
    }
  }

  /* ---- Toast Notifications ---- */
  function toast(message, type = 'info', title = '') {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const borderMap = {
      safe: 'border-teal-500/50',
      critical: 'border-red-500/60',
      warning: 'border-amber-500/50',
      info: 'border-sky-500/50'
    };
    const t = document.createElement('div');
    t.className = `rc-toast ${borderMap[type] || borderMap.info}`;
    t.innerHTML = `
      ${title ? `<div class="text-xs font-bold uppercase tracking-wider mb-1 ${type === 'critical' ? 'text-red-400' : type === 'safe' ? 'text-teal-400' : type === 'warning' ? 'text-amber-400' : 'text-sky-400'}">${esc(title)}</div>` : ''}
      <div>${esc(message)}</div>
    `;
    stack.appendChild(t);
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transition = 'opacity 0.2s ease';
      setTimeout(() => t.remove(), 220);
    }, 4400);
  }

  /* ---- Modal Helper ---- */
  function openModal(title, bodyHtml, maxWidth = '600px') {
    const ov = document.getElementById('modalOverlay');
    ov.classList.remove('hidden');
    ov.innerHTML = `
      <div class="rc-modal" style="max-width:${maxWidth};">
        <div class="flex items-center justify-between px-5 py-4 border-b rc-divider">
          <h3 class="text-base font-bold">${esc(title)}</h3>
          <button data-action="close-modal" class="rc-btn rc-btn-ghost py-1 px-2.5 text-xs">Close</button>
        </div>
        <div class="p-5">${bodyHtml}</div>
      </div>
    `;
  }

  function closeModal() {
    const ov = document.getElementById('modalOverlay');
    ov.classList.add('hidden');
    ov.innerHTML = '';
  }

  /* ---- Login & Auth ---- */
  function renderAuthGate() {
    const login = document.getElementById('loginScreen');
    const shell = document.getElementById('appShell');
    if (!currentUser) {
      login.classList.remove('hidden');
      shell.classList.add('hidden');
      charts.destroyAll();
    } else {
      login.classList.add('hidden');
      shell.classList.remove('hidden');
      const allowed = NAV_ITEMS.filter(n => n.roles.includes(Number(currentUser.role_id)));
      if (!allowed.some(n => n.id === currentRoute)) currentRoute = 'dashboard';
      renderShell();
      renderMain();
    }
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const pass = document.getElementById('loginPassword').value.trim();
    const users = db.getState().users;
    const match = users.find(u => u.email.toLowerCase() === email && u.password_demo === pass);
    if (!match) {
      toast('Invalid demo credentials. Use one of the Quick-Fill role buttons below.', 'critical', 'Sign-In Failed');
      return;
    }
    currentUser = match;
    db.setSessionUser(match);
    db.logAudit(db.getActorLabel(match), '—', 'info', 'USER_LOGIN', `Signed into frontend preview portal as ${match.email}.`);
    renderAuthGate();
    toast(`Welcome back, ${match.name}.`, 'safe', 'Portal Unlocked');
  }

  function quickFill(roleEmail, rolePass) {
    document.getElementById('loginEmail').value = roleEmail;
    document.getElementById('loginPassword').value = rolePass;
    const form = document.getElementById('loginForm');
    if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  }

  function logout() {
    if (currentUser) {
      db.logAudit(db.getActorLabel(currentUser), '—', 'info', 'USER_LOGOUT', `Signed out of frontend preview portal.`);
    }
    currentUser = null;
    db.setSessionUser(null);
    viewState.search = '';
    renderAuthGate();
  }

  /* ---- Shell Rendering ---- */
  function renderShell() {
    const role = db.findById('roles', currentUser.role_id);
    const navEl = document.getElementById('sidebarNav');
    const items = NAV_ITEMS.filter(n => n.roles.includes(Number(currentUser.role_id)));
    navEl.innerHTML = items.map(n => `
      <button data-nav="${n.id}" class="rc-nav-item ${currentRoute === n.id ? 'active' : ''}">
        ${views.icon(n.icon)}
        <span>${esc(n.label)}</span>
      </button>
    `).join('');

    document.getElementById('sidebarUserName').textContent = currentUser.name;
    document.getElementById('sidebarUserRole').textContent = role ? role.name : 'User';
    document.getElementById('topbarRoleBadge').textContent = role ? role.name : 'User';
  }

  function renderMain() {
    const titleObj = NAV_ITEMS.find(n => n.id === currentRoute);
    document.getElementById('topbarTitle').textContent = titleObj ? titleObj.label : 'Command Center';
    const root = document.getElementById('mainContent');

    switch (currentRoute) {
      case 'dashboard':
        root.innerHTML = views.dashboard(currentUser);
        setTimeout(() => charts.renderDashboardCharts(), 15);
        break;
      case 'disasters':
        charts.destroyAll();
        root.innerHTML = views.disasters(currentUser, viewState.search);
        break;
      case 'shelters':
        charts.destroyAll();
        root.innerHTML = views.shelters(currentUser, viewState.search);
        break;
      case 'inventory':
        charts.destroyAll();
        root.innerHTML = views.inventory(currentUser, viewState.search, viewState.invFilter);
        break;
      case 'dispatch':
        charts.destroyAll();
        root.innerHTML = views.dispatch(currentUser);
        break;
      case 'beneficiaries':
        charts.destroyAll();
        root.innerHTML = views.beneficiaries(currentUser, viewState.search);
        break;
      case 'donations':
        charts.destroyAll();
        root.innerHTML = views.donations(currentUser);
        break;
      case 'fieldops':
        charts.destroyAll();
        root.innerHTML = views.fieldOps(currentUser);
        break;
      case 'audit':
        charts.destroyAll();
        root.innerHTML = views.audit(viewState.auditFilter);
        break;
      case 'explorer':
        charts.destroyAll();
        root.innerHTML = views.explorer(viewState.dbTable);
        break;
    }

    // Bind live search input inside current view if present
    const si = document.getElementById('viewSearchInput');
    if (si) {
      si.addEventListener('input', e => {
        const pos = e.target.selectionStart;
        viewState.search = e.target.value;
        renderMain();
        const ref = document.getElementById('viewSearchInput');
        if (ref) {
          ref.focus();
          try { ref.setSelectionRange(pos, pos); } catch {}
        }
      });
    }
  }

  /* ---- Action Handlers & Modals ---- */
  function runDuplicateTest() {
    const res = db.checkDuplicateAidTrigger(1, 1, db.getActorLabel(currentUser));
    if (!res.allowed) {
      openModal('Trigger Blocked: Duplicate Aid Detected', `
        <div class="space-y-4">
          <div class="p-4 rounded-xl border border-red-500/40 bg-red-500/10">
            <p class="font-mono text-xs font-bold text-red-400 mb-1">${esc(res.trigger)}</p>
            <p class="text-sm leading-relaxed">${esc(res.reason)}</p>
          </div>
          <p class="text-xs rc-muted">This event was automatically written to <strong>audit_logs</strong>. Wait until the 7-day cooldown expires or issue a different supply item.</p>
          <div class="flex justify-end"><button data-action="close-modal" class="rc-btn rc-btn-primary">Understood</button></div>
        </div>
      `);
      toast(res.reason, 'critical', 'trg_prevent_duplicate_aid');
      if (currentRoute === 'dashboard' || currentRoute === 'audit') renderMain();
    } else {
      toast('BEN-1001 is currently eligible for Miniket Rice.', 'safe');
    }
  }

  function runExpiredBatchTest() {
    const res = db.checkBatchDispatchTrigger(1, 25, db.getActorLabel(currentUser));
    if (!res.allowed) {
      openModal('Trigger Blocked: Expired Inventory Batch', `
        <div class="space-y-4">
          <div class="p-4 rounded-xl border border-red-500/40 bg-red-500/10">
            <p class="font-mono text-xs font-bold text-red-400 mb-1">${esc(res.trigger)}</p>
            <p class="text-sm leading-relaxed">${esc(res.reason)}</p>
          </div>
          <p class="text-xs rc-muted">FEFO protection forbids loading expired batches onto relief trucks. Select a safe batch (e.g., <code class="font-mono">BCH-2026-05</code>) instead.</p>
          <div class="flex justify-end"><button data-action="close-modal" class="rc-btn rc-btn-primary">Understood</button></div>
        </div>
      `);
      toast(res.reason, 'critical', 'trg_check_batch_expiry_dispatch');
      if (currentRoute === 'dashboard' || currentRoute === 'audit') renderMain();
    }
  }

  function openNewDisasterModal() {
    const locs = db.getState().locations;
    openModal('Log New Disaster Event', `
      <form id="formDisaster" class="space-y-3.5">
        <div><label class="block text-xs font-semibold mb-1">Event Title</label><input name="title" required class="rc-input" placeholder="e.g., Jamalpur Monsoon Flood"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Type</label>
            <select name="type" class="rc-select"><option>Flood</option><option>Cyclone</option><option>Landslide</option><option>Drought</option><option>Fire</option></select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">District</label>
            <select name="location_id" class="rc-select">${locs.map(l => `<option value="${l.id}">${esc(l.district)}</option>`).join('')}</select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Severity</label>
            <select name="severity" class="rc-select"><option>Critical</option><option>High</option><option selected>Moderate</option><option>Low</option></select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Affected People</label><input name="affected" type="number" min="0" value="1500" required class="rc-input"></div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Summary</label><textarea name="summary" rows="2" class="rc-textarea" placeholder="Brief field assessment..."></textarea></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Save Disaster</button>
        </div>
      </form>
    `);
    document.getElementById('formDisaster').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const rec = {
        id: db.nextId('disasters'),
        title: fd.get('title').trim(),
        type: fd.get('type'),
        location_id: Number(fd.get('location_id')),
        severity: fd.get('severity'),
        status: 'Active',
        affected_people: Number(fd.get('affected') || 0),
        reported_date: window.ReliefCoreData.isoOffset(0),
        summary: fd.get('summary').trim()
      };
      db.getState().disasters.unshift(rec);
      db.saveState();
      db.logAudit(db.getActorLabel(currentUser), '—', 'info', 'DISASTER_LOGGED', `Logged ${rec.title} (${rec.severity}).`);
      closeModal();
      renderMain();
      toast(`Disaster "${rec.title}" added.`, 'safe');
    };
  }

  function openNewShelterModal() {
    const state = db.getState();
    openModal('Register Evacuation Shelter', `
      <form id="formShelter" class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Shelter Code</label><input name="code" required class="rc-input" value="SHL-NEW-0${state.shelters.length + 1}"></div>
          <div><label class="block text-xs font-semibold mb-1">District</label>
            <select name="location_id" class="rc-select">${state.locations.map(l => `<option value="${l.id}">${esc(l.district)}</option>`).join('')}</select>
          </div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Shelter Name</label><input name="name" required class="rc-input" placeholder="e.g., Beanibazar High School"></div>
        <div><label class="block text-xs font-semibold mb-1">Linked Disaster</label>
          <select name="disaster_id" class="rc-select">${state.disasters.map(d => `<option value="${d.id}">${esc(d.title)}</option>`).join('')}</select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Current Occupancy</label><input name="occupancy" type="number" min="0" value="320" required class="rc-input"></div>
          <div><label class="block text-xs font-semibold mb-1">Max Capacity</label><input name="capacity" type="number" min="1" value="500" required class="rc-input"></div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Focal Phone</label><input name="contact" class="rc-input" value="01711-000111"></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Create Shelter</button>
        </div>
      </form>
    `);
    document.getElementById('formShelter').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const occ = Number(fd.get('occupancy') || 0);
      const cap = Math.max(1, Number(fd.get('capacity') || 1));
      const sh = {
        id: db.nextId('shelters'),
        code: fd.get('code').trim(),
        name: fd.get('name').trim(),
        disaster_id: Number(fd.get('disaster_id')),
        location_id: Number(fd.get('location_id')),
        capacity: cap,
        occupancy: occ,
        urgency_score: 0,
        urgency_level: 'Low',
        contact: fd.get('contact').trim(),
        water_status: 'Moderate'
      };
      db.getState().shelters.push(sh);
      const trig = db.applyShelterUrgencyTrigger(sh, db.getActorLabel(currentUser));
      closeModal();
      renderMain();
      toast(trig.message, trig.level === 'Critical' ? 'warning' : 'safe', 'trg_update_shelter_urgency');
    };
  }

  function openNewBatchModal() {
    const state = db.getState();
    openModal('Add FEFO Inventory Batch', `
      <form id="formBatch" class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Batch Code</label><input name="batch_code" required class="rc-input" value="BCH-2026-${state.inventory_batches.length + 1}"></div>
          <div><label class="block text-xs font-semibold mb-1">Quantity</label><input name="quantity" type="number" min="1" value="250" required class="rc-input"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Item</label>
            <select name="item_id" class="rc-select">${state.items.map(i => `<option value="${i.id}">${esc(i.name)} (${esc(i.unit)})</option>`).join('')}</select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Warehouse</label>
            <select name="warehouse_id" class="rc-select">${state.warehouses.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select>
          </div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Expiry Date</label><input name="expiry_date" type="date" required class="rc-input" value="${window.ReliefCoreData.isoOffset(90)}"></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Store Batch</button>
        </div>
      </form>
    `);
    document.getElementById('formBatch').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const qty = Number(fd.get('quantity'));
      const batch = {
        id: db.nextId('inventory_batches'),
        batch_code: fd.get('batch_code').trim(),
        item_id: Number(fd.get('item_id')),
        warehouse_id: Number(fd.get('warehouse_id')),
        quantity: qty,
        initial_qty: qty,
        received_date: window.ReliefCoreData.isoOffset(0),
        expiry_date: fd.get('expiry_date')
      };
      state.inventory_batches.push(batch);
      db.saveState();
      db.logAudit(db.getActorLabel(currentUser), '—', 'safe', 'BATCH_ADDED', `Added batch ${batch.batch_code} (${qty} units, expires ${batch.expiry_date}).`);
      closeModal();
      renderMain();
      toast(`Batch ${batch.batch_code} stored and sorted by FEFO.`, 'safe');
    };
  }

  function openNewDispatchModal() {
    const state = db.getState();
    const sorted = db.getSortedFefoBatches();
    openModal('Create Relief Dispatch (FEFO Checked)', `
      <form id="formDispatch" class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Origin Warehouse</label>
            <select name="warehouse_id" class="rc-select">${state.warehouses.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join('')}</select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Target Shelter</label>
            <select name="shelter_id" class="rc-select">${state.shelters.map(s => `<option value="${s.id}">${esc(s.name)} (${s.urgency_level})</option>`).join('')}</select>
          </div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Select Batch (Ordered by Earliest Expiry)</label>
          <select name="batch_id" class="rc-select">
            ${sorted.map(b => {
              const it = db.findById('items', b.item_id);
              const cls = db.classifyBatch(b);
              return `<option value="${b.id}">${esc(b.batch_code)} — ${it ? esc(it.name) : ''} | Qty: ${b.quantity} | Exp: ${b.expiry_date} [${cls.status}]</option>`;
            }).join('')}
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Dispatch Quantity</label><input name="quantity" type="number" min="1" value="50" required class="rc-input"></div>
          <div><label class="block text-xs font-semibold mb-1">Vehicle No</label><input name="vehicle_no" required class="rc-input" value="SYL-TRK-211"></div>
        </div>
        <p class="text-xs rc-muted">Tip: Pick <code class="font-mono">BCH-2025-99</code> to verify live blocking by <code class="font-mono">trg_check_batch_expiry_dispatch</code>.</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Authorize Dispatch</button>
        </div>
      </form>
    `);
    document.getElementById('formDispatch').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const batchId = Number(fd.get('batch_id'));
      const qty = Number(fd.get('quantity'));
      const check = db.checkBatchDispatchTrigger(batchId, qty, db.getActorLabel(currentUser));
      if (!check.allowed) {
        toast(check.reason, 'critical', check.trigger || 'Dispatch Blocked');
        return;
      }
      const code = `DSP-2026-0${state.dispatches.length + 1}`;
      const dp = {
        id: db.nextId('dispatches'),
        dispatch_code: code,
        warehouse_id: Number(fd.get('warehouse_id')),
        shelter_id: Number(fd.get('shelter_id')),
        created_by: currentUser.id,
        dispatch_date: window.ReliefCoreData.isoOffset(0),
        status: 'Pending',
        vehicle_no: fd.get('vehicle_no').trim()
      };
      state.dispatches.unshift(dp);
      state.dispatch_items.push({ id: db.nextId('dispatch_items'), dispatch_id: dp.id, batch_id: batchId, quantity: qty });
      check.batch.quantity = Math.max(0, Number(check.batch.quantity) - qty);
      db.saveState();
      db.logAudit(db.getActorLabel(currentUser), 'trg_check_batch_expiry_dispatch', 'safe', 'DISPATCH_CREATED', `Created ${code} using valid FEFO batch ${check.batch.batch_code} (${qty} units).`);
      closeModal();
      renderMain();
      toast(`Dispatch ${code} created and stock deducted.`, 'safe');
    };
  }

  function openNewBeneficiaryModal() {
    const state = db.getState();
    const nextCode = `BEN-${1001 + state.beneficiaries.length}`;
    openModal('Register Beneficiary Family', `
      <form id="formBen" class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Beneficiary Code</label><input name="code" required class="rc-input" value="${nextCode}"></div>
          <div><label class="block text-xs font-semibold mb-1">NID (Last 4 Digits)</label><input name="nid_last4" required maxlength="4" class="rc-input" value="2491"></div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Full Name</label><input name="full_name" required class="rc-input" placeholder="Head of household name"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Assigned Shelter</label>
            <select name="shelter_id" class="rc-select">${state.shelters.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Family Size</label><input name="family_size" type="number" min="1" value="4" required class="rc-input"></div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Phone</label><input name="phone" class="rc-input" value="01712-000999"></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Register</button>
        </div>
      </form>
    `);
    document.getElementById('formBen').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const ben = {
        id: db.nextId('beneficiaries'),
        code: fd.get('code').trim(),
        full_name: fd.get('full_name').trim(),
        shelter_id: Number(fd.get('shelter_id')),
        nid_last4: fd.get('nid_last4').trim(),
        family_size: Number(fd.get('family_size') || 1),
        phone: fd.get('phone').trim(),
        registered_date: window.ReliefCoreData.isoOffset(0)
      };
      state.beneficiaries.push(ben);
      db.saveState();
      db.logAudit(db.getActorLabel(currentUser), '—', 'info', 'BENEFICIARY_ADDED', `Registered ${ben.full_name} (${ben.code}).`);
      closeModal();
      renderMain();
      toast(`${ben.full_name} (${ben.code}) registered.`, 'safe');
    };
  }

  function openNewAidModal(preBenId = 1) {
    const state = db.getState();
    openModal('Record Aid Distribution (7-Day Duplicate Check)', `
      <form id="formAid" class="space-y-3.5">
        <div><label class="block text-xs font-semibold mb-1">Beneficiary</label>
          <select name="beneficiary_id" class="rc-select">
            ${state.beneficiaries.map(b => `<option value="${b.id}" ${Number(b.id) === Number(preBenId) ? 'selected' : ''}>${esc(b.code)} — ${esc(b.full_name)}</option>`).join('')}
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Relief Item</label>
            <select name="item_id" class="rc-select">${state.items.map(i => `<option value="${i.id}">${esc(i.name)} (${esc(i.unit)})</option>`).join('')}</select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Quantity</label><input name="quantity" type="number" min="1" value="5" required class="rc-input"></div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Note</label><input name="note" class="rc-input" value="Field distribution handover"></div>
        <p class="text-xs rc-muted">Tip: Issuing <strong>Miniket Rice</strong> to <strong>BEN-1001</strong> triggers the live 7-day blocker.</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Verify & Handover</button>
        </div>
      </form>
    `);
    document.getElementById('formAid').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const benId = Number(fd.get('beneficiary_id'));
      const itemId = Number(fd.get('item_id'));
      const qty = Number(fd.get('quantity'));
      const dup = db.checkDuplicateAidTrigger(benId, itemId, db.getActorLabel(currentUser));
      if (!dup.allowed) {
        toast(dup.reason, 'critical', 'trg_prevent_duplicate_aid');
        return;
      }
      const batch = db.pickRecommendedFefoBatch(itemId);
      if (!batch || batch.quantity < qty) {
        toast('No non-expired FEFO batch has sufficient stock for this item.', 'warning', 'Insufficient FEFO Stock');
        return;
      }
      batch.quantity -= qty;
      state.aid_distributions.push({
        id: db.nextId('aid_distributions'),
        beneficiary_id: benId,
        item_id: itemId,
        batch_id: batch.id,
        quantity: qty,
        distributed_date: window.ReliefCoreData.isoOffset(0),
        issued_by: currentUser.id,
        note: fd.get('note').trim()
      });
      db.saveState();
      db.logAudit(db.getActorLabel(currentUser), 'trg_prevent_duplicate_aid', 'safe', 'AID_DISTRIBUTED', `Issued ${qty} ${dup.item.unit} ${dup.item.name} from FEFO batch ${batch.batch_code} to ${dup.beneficiary.full_name} (${dup.beneficiary.code}).`);
      closeModal();
      renderMain();
      toast(`Handover verified using earliest safe batch ${batch.batch_code}.`, 'safe');
    };
  }

  function openNewDonationModal() {
    const state = db.getState();
    openModal('Submit Cash or Goods Donation', `
      <form id="formDon" class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Donation Type</label>
            <select id="donTypeSelect" name="type" class="rc-select"><option value="Cash">Cash (৳ BDT)</option><option value="Goods">Relief Goods</option></select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Payment / Drop Ref</label><input name="payment_ref" required class="rc-input" value="bKash-TXN-${Math.floor(10000 + Math.random()*89999)}"></div>
        </div>
        <div id="donCashBox">
          <label class="block text-xs font-semibold mb-1">Amount (৳ BDT)</label>
          <input name="amount" type="number" min="100" value="25000" class="rc-input">
        </div>
        <div id="donGoodsBox" class="hidden grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Item</label>
            <select name="item_id" class="rc-select">${state.items.map(i => `<option value="${i.id}">${esc(i.name)} (${esc(i.unit)})</option>`).join('')}</select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Quantity</label><input name="goods_qty" type="number" min="1" value="100" class="rc-input"></div>
        </div>
        <div><label class="block text-xs font-semibold mb-1">Notes</label><textarea name="notes" rows="2" class="rc-textarea" placeholder="Optional dedication or target district..."></textarea></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Submit Pledge</button>
        </div>
      </form>
    `);
    document.getElementById('donTypeSelect').onchange = e => {
      const isGoods = e.target.value === 'Goods';
      document.getElementById('donCashBox').classList.toggle('hidden', isGoods);
      document.getElementById('donGoodsBox').classList.toggle('hidden', !isGoods);
    };
    document.getElementById('formDon').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const type = fd.get('type');
      const id = db.nextId('donations');
      const receiptNo = `RC-DON-2026-${String(id).padStart(3, '0')}`;
      const itemObj = db.findById('items', fd.get('item_id'));
      const gQty = Number(fd.get('goods_qty') || 0);
      const don = {
        id,
        receipt_no: receiptNo,
        donor_id: currentUser.id,
        donor_name: currentUser.name,
        type,
        amount: type === 'Cash' ? Number(fd.get('amount') || 0) : 0,
        status: 'Pending',
        payment_ref: fd.get('payment_ref').trim(),
        donated_date: window.ReliefCoreData.isoOffset(0),
        notes: type === 'Goods'
          ? `${gQty} ${itemObj ? itemObj.unit : 'units'} ${itemObj ? itemObj.name : ''} — ${fd.get('notes').trim()}`
          : (fd.get('notes').trim() || 'Disaster relief contribution')
      };
      state.donations.push(don);
      if (type === 'Goods') {
        state.donation_items.push({
          id: db.nextId('donation_items'),
          donation_id: id,
          item_id: Number(fd.get('item_id')),
          quantity: gQty,
          target_warehouse_id: 2,
          expiry_date: window.ReliefCoreData.isoOffset(180)
        });
      }
      db.saveState();
      db.logAudit(db.getActorLabel(currentUser), '—', 'info', 'DONATION_SUBMITTED', `Submitted ${receiptNo} (${type}) awaiting Admin verification.`);
      closeModal();
      renderMain();
      toast(`Donation ${receiptNo} submitted (Pending Admin verification).`, 'safe');
    };
  }

  function openNewVolunteerModal() {
    const state = db.getState();
    openModal('Add Field Volunteer', `
      <form id="formVol" class="space-y-3.5">
        <div><label class="block text-xs font-semibold mb-1">Full Name</label><input name="full_name" required class="rc-input"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Phone</label><input name="phone" required class="rc-input" value="01715-223344"></div>
          <div><label class="block text-xs font-semibold mb-1">District</label>
            <select name="location_id" class="rc-select">${state.locations.map(l => `<option value="${l.id}">${esc(l.district)}</option>`).join('')}</select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold mb-1">Primary Skill</label>
            <select name="skill" class="rc-select"><option>Logistics</option><option>Medical Aid</option><option>Rescue Boat</option><option>Field Registration</option><option>Warehouse Ops</option></select>
          </div>
          <div><label class="block text-xs font-semibold mb-1">Status</label>
            <select name="status" class="rc-select"><option>Active</option><option>Standby</option></select>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
          <button type="submit" class="rc-btn rc-btn-primary">Save Volunteer</button>
        </div>
      </form>
    `);
    document.getElementById('formVol').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const vol = {
        id: db.nextId('volunteers'),
        full_name: fd.get('full_name').trim(),
        phone: fd.get('phone').trim(),
        location_id: Number(fd.get('location_id')),
        skill: fd.get('skill'),
        status: fd.get('status')
      };
      state.volunteers.push(vol);
      db.saveState();
      db.logAudit(db.getActorLabel(currentUser), '—', 'info', 'VOLUNTEER_ADDED', `Added volunteer ${vol.full_name} (${vol.skill}).`);
      closeModal();
      renderMain();
      toast(`Volunteer ${vol.full_name} added.`, 'safe');
    };
  }

  function openPrintReceipt(donId) {
    const don = db.findById('donations', donId);
    if (!don) return;
    const html = `
      <div class="rc-receipt-sheet rounded-xl p-6 bg-white text-slate-900 border-2 border-slate-800 space-y-5">
        <div class="flex items-start justify-between border-b-2 border-slate-200 pb-4">
          <div class="flex items-center gap-3">
            <img src="assets/logo.svg" alt="ReliefCore" class="w-11 h-11 rounded-lg">
            <div>
              <h2 class="text-xl font-extrabold tracking-tight text-slate-900">ReliefCore</h2>
              <p class="text-[11px] uppercase tracking-widest text-teal-700 font-bold">Verified Donation Certificate</p>
            </div>
          </div>
          <div class="text-right text-xs">
            <p class="font-mono font-bold text-slate-900">${esc(don.receipt_no)}</p>
            <p class="text-slate-500">Issued: ${esc(don.donated_date)}</p>
            <span class="inline-block mt-1 px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold text-[10px] uppercase">VERIFIED</span>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-4 text-xs">
          <div><p class="text-slate-500 uppercase font-semibold">Donor Name</p><p class="text-sm font-bold mt-0.5">${esc(don.donor_name)}</p></div>
          <div><p class="text-slate-500 uppercase font-semibold">Reference ID</p><p class="font-mono font-bold mt-0.5">${esc(don.payment_ref)}</p></div>
          <div><p class="text-slate-500 uppercase font-semibold">Contribution Type</p><p class="font-bold mt-0.5">${esc(don.type)}</p></div>
          <div><p class="text-slate-500 uppercase font-semibold">Verified Amount / Details</p><p class="text-sm font-extrabold text-teal-700 mt-0.5">${don.type === 'Cash' ? views.bdt(don.amount) : esc(don.notes)}</p></div>
        </div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
          ${don.type === 'Cash' ? esc(don.notes) : 'Goods recorded and indexed into ReliefCore FEFO inventory.'}
        </div>
        <div class="flex items-end justify-between pt-4 border-t border-slate-200 text-[11px] text-slate-500">
          <div>
            <p class="font-semibold text-slate-700">ReliefCore DBMS Course Project • Eastern University</p>
            <p>Simulated frontend receipt (browser localStorage prototype)</p>
          </div>
          <div class="text-right">
            <div class="w-32 border-t border-slate-700 mb-1"></div>
            <p class="font-semibold text-slate-800">Authorized Signature</p>
          </div>
        </div>
      </div>
    `;
    document.getElementById('printArea').innerHTML = html;
    openModal(`Donation Certificate — ${don.receipt_no}`, `
      ${html}
      <div class="flex justify-end gap-2 mt-4 no-print">
        <button data-action="close-modal" class="rc-btn rc-btn-ghost">Close</button>
        <button onclick="window.print()" class="rc-btn rc-btn-primary">${views.icon('printer', 'w-4 h-4')} Print Receipt</button>
      </div>
    `, '680px');
  }

  /* ---- Global Event Delegation ---- */
  function bindEvents() {
    document.getElementById('loginForm').addEventListener('submit', handleLoginSubmit);

    document.body.addEventListener('click', e => {
      const btn = e.target.closest('button, [data-nav], [data-action]');
      if (!btn) return;

      // Mobile sidebar overlay click handled separately
      const nav = btn.dataset.nav;
      if (nav) {
        currentRoute = nav;
        viewState.search = '';
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarBackdrop').classList.add('hidden');
        renderShell();
        renderMain();
        return;
      }

      const action = btn.dataset.action;
      if (!action) return;

      switch (action) {
        case 'quick-login':
          quickFill(btn.dataset.email, btn.dataset.pass);
          break;
        case 'logout':
          logout();
          break;
        case 'toggle-theme':
          applyTheme(document.documentElement.classList.contains('light') ? 'dark' : 'light');
          break;
        case 'toggle-sidebar':
          document.getElementById('sidebar').classList.toggle('open');
          document.getElementById('sidebarBackdrop').classList.toggle('hidden');
          break;
        case 'close-modal':
          closeModal();
          break;
        case 'test-dup-aid':
          runDuplicateTest();
          break;
        case 'test-exp-batch':
          runExpiredBatchTest();
          break;
        case 'open-new-disaster':
          openNewDisasterModal();
          break;
        case 'toggle-disaster-status': {
          const d = db.findById('disasters', btn.dataset.id);
          if (d) {
            d.status = d.status === 'Active' ? 'Resolved' : 'Active';
            db.saveState();
            db.logAudit(db.getActorLabel(currentUser), '—', 'info', 'DISASTER_UPDATED', `${d.title} status changed to ${d.status}.`);
            renderMain();
            toast(`${d.title} marked ${d.status}.`, 'safe');
          }
          break;
        }
        case 'delete-disaster': {
          const id = Number(btn.dataset.id);
          const s = db.getState();
          const d = db.findById('disasters', id);
          s.disasters = s.disasters.filter(x => Number(x.id) !== id);
          db.saveState();
          if (d) db.logAudit(db.getActorLabel(currentUser), '—', 'warning', 'DISASTER_DELETED', `Deleted disaster record: ${d.title}.`);
          renderMain();
          toast('Disaster record removed.', 'warning');
          break;
        }
        case 'open-new-shelter':
          openNewShelterModal();
          break;
        case 'adjust-shelter': {
          const sh = db.findById('shelters', btn.dataset.id);
          if (sh) {
            const delta = Number(btn.dataset.delta || 0);
            sh.occupancy = Math.max(0, Math.min(sh.capacity + 200, Number(sh.occupancy) + delta));
            const trig = db.applyShelterUrgencyTrigger(sh, db.getActorLabel(currentUser));
            renderMain();
            toast(trig.message, trig.level === 'Critical' ? 'warning' : 'safe', 'trg_update_shelter_urgency');
          }
          break;
        }
        case 'set-inv-filter':
          viewState.invFilter = btn.dataset.filter;
          renderMain();
          break;
        case 'open-new-batch':
          openNewBatchModal();
          break;
        case 'open-new-dispatch':
          openNewDispatchModal();
          break;
        case 'advance-dispatch': {
          const dp = db.findById('dispatches', btn.dataset.id);
          if (dp) {
            dp.status = dp.status === 'Pending' ? 'In Transit' : 'Delivered';
            db.saveState();
            db.logAudit(db.getActorLabel(currentUser), '—', 'info', 'DISPATCH_UPDATED', `${dp.dispatch_code} advanced to ${dp.status}.`);
            renderMain();
            toast(`${dp.dispatch_code} marked ${dp.status}.`, 'safe');
          }
          break;
        }
        case 'open-new-beneficiary':
          openNewBeneficiaryModal();
          break;
        case 'open-new-aid':
          openNewAidModal(btn.dataset.benId || 1);
          break;
        case 'open-new-donation':
          openNewDonationModal();
          break;
        case 'verify-donation': {
          const res = db.verifyDonation(btn.dataset.id, db.getActorLabel(currentUser));
          if (res.ok) {
            renderMain();
            toast(res.detail, 'safe', 'trg_audit_donation_status');
          } else {
            toast(res.reason, 'warning');
          }
          break;
        }
        case 'print-receipt':
          openPrintReceipt(btn.dataset.id);
          break;
        case 'open-new-volunteer':
          openNewVolunteerModal();
          break;
        case 'set-audit-filter':
          viewState.auditFilter = btn.dataset.filter;
          renderMain();
          break;
        case 'select-db-table':
          viewState.dbTable = btn.dataset.table;
          renderMain();
          break;
        case 'export-json': {
          const blob = new Blob([db.exportJSON()], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'reliefcore-localstorage-export.json';
          a.click();
          URL.revokeObjectURL(url);
          toast('Exported all 17 tables as JSON.', 'safe');
          break;
        }
        case 'reset-demo-db':
          openModal('Reset Demo Database?', `
            <p class="text-sm mb-4">This restores all 17 <code class="font-mono">localStorage</code> tables back to the clean ReliefCore seed values (3 Active Disasters, ৳750,000 Verified Donations, 3,260/4,450 Occupancy, 16 FEFO Batches).</p>
            <div class="flex justify-end gap-2">
              <button data-action="close-modal" class="rc-btn rc-btn-ghost">Cancel</button>
              <button data-action="confirm-reset-db" class="rc-btn rc-btn-danger">Reset Now</button>
            </div>
          `, '460px');
          break;
        case 'confirm-reset-db':
          db.resetAll();
          closeModal();
          renderMain();
          toast('All 17 tables reset to clean demo seed.', 'safe');
          break;
      }
    });

    document.getElementById('sidebarBackdrop').addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarBackdrop').classList.add('hidden');
    });
  }

  /* ---- Init ---- */
  applyTheme(db.getTheme());
  bindEvents();
  renderAuthGate();
})();
