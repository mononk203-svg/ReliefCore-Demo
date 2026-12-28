/* ReliefCore Browser Database Layer (localStorage Persistence + 4 Trigger Simulations)
 * NOTE: Simulates relational DBMS tables & triggers strictly in the browser.
 * No live MySQL server or PHP backend is included in this frontend-only package.
 */

window.ReliefCoreDB = (function () {
  const STORAGE_KEY = 'reliefcore_frontend_only_v2';
  const SESSION_KEY = 'reliefcore_session_user_v2';
  const THEME_KEY = 'reliefcore_theme_v2';
  const DUPLICATE_WINDOW_DAYS = 7;

  let state = null;
state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.meta && parsed.meta.version === '2.0-frontend-only') {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('ReliefCore: localStorage load failed, re-seeding demo data.', e);
    }
    const fresh = window.ReliefCoreData.createSeedState();
    saveState(fresh);
    return fresh;
  }

  function saveState(next) {
    state = next || state;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('ReliefCore: Failed to persist state.', e);
    }
  }

  function resetAll() {
    state = window.ReliefCoreData.createSeedState();
    saveState(state);
    return state;
  }

  function getState() {
    return state;
  }

  function nextId(table) {
    const rows = state[table] || [];
    if (!rows.length) return 1;
    return Math.max(...rows.map(r => Number(r.id) || 0)) + 1;
  }

  function findById(table, id) {
    return (state[table] || []).find(r => Number(r.id) === Number(id)) || null;
  }

  function getTodayMidnight() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function daysBetween(fromIso, toIso) {
    const a = new Date(fromIso + 'T00:00:00');
    const b = toIso ? new Date(toIso + 'T00:00:00') : getTodayMidnight();
    return Math.round((a.getTime() - b.getTime()) / 86400000);
  }

  /* FEFO Expiry Classification
   * < 0 days: Expired | 0-7 days: Critical | 8-30 days: Warning | > 30 days: Safe
   */
  function classifyBatch(batch) {
    const daysLeft = daysBetween(batch.expiry_date);
    if (daysLeft < 0) return { status: 'Expired', badge: 'badge-expired', daysLeft, rank: 0 };
    if (daysLeft <= 7) return { status: 'Critical', badge: 'badge-critical', daysLeft, rank: 1 };
    if (daysLeft <= 30) return { status: 'Warning', badge: 'badge-warning', daysLeft, rank: 2 };
    return { status: 'Safe', badge: 'badge-safe', daysLeft, rank: 3 };
  }

  function getSortedFefoBatches() {
    return [...state.inventory_batches].sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
  }

  function getFefoSummary() {
    const counts = { Expired: 0, Critical: 0, Warning: 0, Safe: 0, total: state.inventory_batches.length };
    state.inventory_batches.forEach(b => {
      counts[classifyBatch(b).status] += 1;
    });
    return counts;
  }

  function pickRecommendedFefoBatch(itemId) {
    const candidates = getSortedFefoBatches().filter(b =>
      Number(b.item_id) === Number(itemId) &&
      classifyBatch(b).status !== 'Expired' &&
      Number(b.quantity) > 0
    );
    return candidates[0] || null;
  }

  /* TRIGGER 1: trg_audit_donation_status (plus shared Audit Log writer) */
  function logAudit(actorLabel, triggerName, severity, action, details) {
    const entry = {
      id: nextId('audit_logs'),
      timestamp: new Date().toISOString(),
      actor: actorLabel || 'System',
      trigger_name: triggerName || '—',
      severity: severity || 'info',
      action,
      details
    };
    state.audit_logs.unshift(entry);
    saveState();
    return entry;
  }

  /* TRIGGER 2: trg_update_shelter_urgency */
  function computeUrgency(occupancy, capacity) {
    const cap = Math.max(1, Number(capacity) || 1);
    const occ = Math.max(0, Number(occupancy) || 0);
    const pct = Math.min(999, Math.round((occ / cap) * 100));
    let level = 'Low';
    if (pct >= 85) level = 'Critical';
    else if (pct >= 70) level = 'High';
    else if (pct >= 45) level = 'Moderate';
    return { score: pct, level };
  }

  function applyShelterUrgencyTrigger(shelter, actorLabel) {
    const prevLevel = shelter.urgency_level;
    const calc = computeUrgency(shelter.occupancy, shelter.capacity);
    shelter.urgency_score = calc.score;
    shelter.urgency_level = calc.level;
    saveState();
    const msg = `${shelter.name} occupancy updated to ${shelter.occupancy}/${shelter.capacity} (${calc.score}%) → ${calc.level}${prevLevel && prevLevel !== calc.level ? ` (was ${prevLevel})` : ''}.`;
    logAudit(actorLabel, 'trg_update_shelter_urgency', calc.level === 'Critical' ? 'warning' : 'info', 'URGENCY_RECALCULATED', msg);
    return { level: calc.level, score: calc.score, prevLevel, message: msg };
  }

  /* TRIGGER 3: trg_check_batch_expiry_dispatch */
  function checkBatchDispatchTrigger(batchId, qty, actorLabel) {
    const batch = findById('inventory_batches', batchId);
    if (!batch) {
      return { allowed: false, reason: 'Batch record not found.' };
    }
    const cls = classifyBatch(batch);
    const requested = Number(qty) || 0;
    if (cls.status === 'Expired') {
      const msg = `Blocked dispatch of expired batch ${batch.batch_code} (expired ${batch.expiry_date}).`;
      logAudit(actorLabel, 'trg_check_batch_expiry_dispatch', 'critical', 'DISPATCH_BLOCKED', msg);
      return { allowed: false, trigger: 'trg_check_batch_expiry_dispatch', reason: msg };
    }
    if (requested <= 0) {
      return { allowed: false, reason: 'Dispatch quantity must be greater than zero.' };
    }
    if (requested > Number(batch.quantity)) {
      const msg = `Insufficient stock in ${batch.batch_code}: requested ${requested}, available ${batch.quantity}.`;
      logAudit(actorLabel, 'trg_check_batch_expiry_dispatch', 'warning', 'STOCK_BLOCKED', msg);
      return { allowed: false, trigger: 'trg_check_batch_expiry_dispatch', reason: msg };
    }
    return { allowed: true, batch, statusInfo: cls };
  }

  /* TRIGGER 4: trg_prevent_duplicate_aid (7-day duplicate blocker) */
  function checkDuplicateAidTrigger(beneficiaryId, itemId, actorLabel) {
    const ben = findById('beneficiaries', beneficiaryId);
    const item = findById('items', itemId);
    if (!ben || !item) return { allowed: false, reason: 'Beneficiary or item not found.' };

    const recentClaims = state.aid_distributions
      .filter(a => Number(a.beneficiary_id) === Number(beneficiaryId) && Number(a.item_id) === Number(itemId))
      .sort((a, b) => b.distributed_date.localeCompare(a.distributed_date));

    if (recentClaims.length > 0) {
      const latest = recentClaims[0];
      const elapsedDays = Math.abs(daysBetween(latest.distributed_date));
      if (elapsedDays < DUPLICATE_WINDOW_DAYS) {
        const waitDays = DUPLICATE_WINDOW_DAYS - elapsedDays;
        const msg = `Blocked repeat ${item.name} claim for ${ben.full_name} (${ben.code}). Last received ${elapsedDays} day(s) ago (${latest.distributed_date}). Eligible again in ${waitDays} day(s).`;
        logAudit(actorLabel, 'trg_prevent_duplicate_aid', 'critical', 'DUPLICATE_AID_BLOCKED', msg);
        return {
          allowed: false,
          trigger: 'trg_prevent_duplicate_aid',
          reason: msg,
          lastClaim: latest,
          waitDays,
          elapsedDays
        };
      }
    }
    return { allowed: true, beneficiary: ben, item };
  }

  /* Verify Donation -> triggers trg_audit_donation_status and auto-adds stock for Goods */
  function verifyDonation(donationId, actorLabel) {
    const don = findById('donations', donationId);
    if (!don) return { ok: false, reason: 'Donation not found.' };
    if (don.status === 'Verified') return { ok: false, reason: 'Donation already verified.' };

    don.status = 'Verified';
    let stockNote = '';

    if (don.type === 'Goods') {
      const linkedItems = state.donation_items.filter(di => Number(di.donation_id) === Number(don.id));
      linkedItems.forEach(di => {
        const item = findById('items', di.item_id);
        const batchNum = String(state.inventory_batches.length + 1).padStart(2, '0');
        const batchCode = `BCH-DON-${batchNum}`;
        state.inventory_batches.push({
          id: nextId('inventory_batches'),
          batch_code: batchCode,
          item_id: di.item_id,
          warehouse_id: di.target_warehouse_id || 2,
          quantity: Number(di.quantity),
          initial_qty: Number(di.quantity),
          received_date: window.ReliefCoreData.isoOffset(0),
          expiry_date: di.expiry_date || window.ReliefCoreData.isoOffset(180)
        });
        stockNote += ` Auto-added ${di.quantity} ${item ? item.unit : 'units'} of ${item ? item.name : 'item'} as batch ${batchCode}.`;
      });
    }

    saveState();
    const detail = don.type === 'Cash'
      ? `Verified cash donation ${don.receipt_no} (৳${Number(don.amount).toLocaleString('en-US')}) from ${don.donor_name}.`
      : `Verified goods donation ${don.receipt_no} from ${don.donor_name}.${stockNote}`;
    logAudit(actorLabel, 'trg_audit_donation_status', 'safe', 'DONATION_VERIFIED', detail);
    return { ok: true, donation: don, detail };
  }

  /* Summary KPIs matching ReliefCore overview */
  function getDashboardMetrics() {
    const activeDisasters = state.disasters.filter(d => d.status === 'Active').length;
    const totalAffected = state.disasters
      .filter(d => d.status === 'Active')
      .reduce((sum, d) => sum + (Number(d.affected_people) || 0), 0);
    const verifiedCash = state.donations
      .filter(d => d.status === 'Verified' && d.type === 'Cash')
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const pendingDonations = state.donations.filter(d => d.status === 'Pending').length;
    const totalOccupancy = state.shelters.reduce((sum, s) => sum + (Number(s.occupancy) || 0), 0);
    const totalCapacity = state.shelters.reduce((sum, s) => sum + (Number(s.capacity) || 0), 0);
    const occupancyPct = totalCapacity > 0 ? Math.round((totalOccupancy / totalCapacity) * 100) : 0;
    const criticalShelters = state.shelters.filter(s => s.urgency_level === 'Critical').length;
    const fefo = getFefoSummary();
    return {
      activeDisasters,
      totalAffected,
      verifiedCash,
      pendingDonations,
      totalOccupancy,
      totalCapacity,
      occupancyPct,
      criticalShelters,
      fefo
    };
  }

  /* Session & Theme Helpers */
  function getSessionUser() {
    try {
      const id = localStorage.getItem(SESSION_KEY);
      if (!id) return null;
      return findById('users', Number(id));
    } catch {
      return null;
    }
  }

  function setSessionUser(user) {
    if (!user) localStorage.removeItem(SESSION_KEY);
    else localStorage.setItem(SESSION_KEY, String(user.id));
  }

  function getTheme() {
    return localStorage.getItem(THEME_KEY) || 'dark';
  }

  function setTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
  }

  function getActorLabel(user) {
    if (!user) return 'Guest';
    const role = findById('roles', user.role_id);
    return `${user.name} (${role ? role.name : 'User'})`;
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  return {
    STORAGE_KEY,
    DUPLICATE_WINDOW_DAYS,
    getState,
    saveState,
    resetAll,
    nextId,
    findById,
    daysBetween,
    classifyBatch,
    getSortedFefoBatches,
    getFefoSummary,
    pickRecommendedFefoBatch,
    logAudit,
    computeUrgency,
    applyShelterUrgencyTrigger,
    checkBatchDispatchTrigger,
    checkDuplicateAidTrigger,
    verifyDonation,
    getDashboardMetrics,
    getSessionUser,
    setSessionUser,
    getTheme,
    setTheme,
    getActorLabel,
    exportJSON
  };
})();
