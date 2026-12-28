/* ReliefCore Frontend-Only Seed Dataset & 17-Table Schema Metadata
 * All dates are offset relative to today so expiry badges & the 7-day duplicate-aid
 * window always demonstrate correctly whenever the browser opens index.html.
 * Only BCH-2025-99 uses a fixed past date (2025-11-15) so it stays permanently expired.
 */

window.ReliefCoreData = (function () {
  function isoOffset(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function tsOffset(days, hour, min) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, min, 0, 0);
    return d.toISOString();
  }

  const SCHEMA_META = [
    { name: 'roles', pk: 'id', fk: '—', group: 'Access & Security', desc: 'Defines Admin, Relief Coordinator, and Donor permissions.' },
    { name: 'users', pk: 'id', fk: 'role_id → roles.id', group: 'Access & Security', desc: 'Portal accounts (demo quick-fill simulated in browser).' },
    { name: 'locations', pk: 'id', fk: '—', group: 'Operations', desc: 'Bangladesh districts and divisions for relief mapping.' },
    { name: 'disasters', pk: 'id', fk: 'location_id → locations.id', group: 'Operations', desc: 'Active and resolved floods, cyclones, and emergencies.' },
    { name: 'shelters', pk: 'id', fk: 'disaster_id, location_id', group: 'Operations', desc: 'Evacuation centers with occupancy and auto urgency level.' },
    { name: 'item_categories', pk: 'id', fk: '—', group: 'Inventory (FEFO)', desc: 'Supply groups: food, water, medicine, hygiene, shelter.' },
    { name: 'items', pk: 'id', fk: 'category_id → item_categories.id', group: 'Inventory (FEFO)', desc: 'Catalog of relief items and measurement units.' },
    { name: 'warehouses', pk: 'id', fk: 'location_id → locations.id', group: 'Inventory (FEFO)', desc: 'Central and regional depots storing relief batches.' },
    { name: 'inventory_batches', pk: 'id', fk: 'item_id, warehouse_id', group: 'Inventory (FEFO)', desc: 'Expiry-tracked stock lots prioritized via FEFO rules.' },
    { name: 'donations', pk: 'id', fk: 'donor_id → users.id', group: 'Funding', desc: 'Cash (৳) and goods contributions with verification status.' },
    { name: 'donation_items', pk: 'id', fk: 'donation_id, item_id', group: 'Funding', desc: 'Itemized breakdown for goods donations.' },
    { name: 'beneficiaries', pk: 'id', fk: 'shelter_id → shelters.id', group: 'Distribution', desc: 'Registered displaced families tracked for fair aid.' },
    { name: 'volunteers', pk: 'id', fk: 'location_id → locations.id', group: 'Field Team', desc: 'Assigned field responders, skills, and availability.' },
    { name: 'dispatches', pk: 'id', fk: 'warehouse_id, shelter_id, created_by', group: 'Distribution', desc: 'Outgoing relief shipments from depots to shelters.' },
    { name: 'dispatch_items', pk: 'id', fk: 'dispatch_id, batch_id', group: 'Distribution', desc: 'Specific FEFO batches loaded onto each dispatch.' },
    { name: 'aid_distributions', pk: 'id', fk: 'beneficiary_id, item_id, batch_id', group: 'Distribution', desc: 'Family handover ledger enforcing the 7-day blocker rule.' },
    { name: 'audit_logs', pk: 'id', fk: 'user_id → users.id', group: 'Governance', desc: 'Immutable activity diary capturing trigger actions.' }
  ];

  function createSeedState() {
    return {
      meta: {
        version: '2.0-frontend-only',
        mode: 'localStorage Simulation (No live MySQL)',
        seededAt: new Date().toISOString()
      },
      roles: [
        { id: 1, name: 'Admin', description: 'System supervisor with full access, verification, and 17-table explorer.' },
        { id: 2, name: 'Relief Coordinator', description: 'Field manager handling disasters, shelters, FEFO stock, dispatches, and aid.' },
        { id: 3, name: 'Donor', description: 'Supporter contributing cash or relief goods and printing verified receipts.' }
      ],
      users: [
        { id: 1, name: 'Md. Mezbaul Islam Manan', email: 'admin@reliefcore.org', password_demo: 'admin123', role_id: 1, phone: '01700-000085', status: 'Active', student_id: '251400085' },
        { id: 2, name: 'Abdul Hasib', email: 'coordinator@reliefcore.org', password_demo: 'coord123', role_id: 2, phone: '01700-000073', status: 'Active', student_id: '242400073' },
        { id: 3, name: 'Tasnim Rahman', email: 'donor@reliefcore.org', password_demo: 'donor123', role_id: 3, phone: '01811-552201', status: 'Active', student_id: '—' },
        { id: 4, name: 'Apex Relief Foundation', email: 'foundation@reliefcore.org', password_demo: 'donor123', role_id: 3, phone: '01911-440099', status: 'Active', student_id: '—' },
        { id: 5, name: 'Sadia Afrin', email: 'field@reliefcore.org', password_demo: 'coord123', role_id: 2, phone: '01611-778812', status: 'Active', student_id: '—' }
      ],
      locations: [
        { id: 1, district: 'Sylhet', division: 'Sylhet', risk_zone: 'Flash Flood' },
        { id: 2, district: 'Sunamganj', division: 'Sylhet', risk_zone: 'Haor Flood' },
        { id: 3, district: "Cox's Bazar", division: 'Chattogram', risk_zone: 'Cyclone' },
        { id: 4, district: 'Kurigram', division: 'Rangpur', risk_zone: 'River Erosion' },
        { id: 5, district: 'Feni', division: 'Chattogram', risk_zone: 'Monsoon Flood' },
        { id: 6, district: 'Dhaka', division: 'Dhaka', risk_zone: 'Logistics Hub' }
      ],
      disasters: [
        { id: 1, title: 'Sylhet Flash Flood 2026', type: 'Flood', location_id: 1, severity: 'Critical', status: 'Active', affected_people: 18500, reported_date: isoOffset(-6), summary: 'Surma and Sari-Gowain river levels exceeded danger marks across Sylhet & Sunamganj.' },
        { id: 2, title: "Cox's Bazar Cyclone Alert", type: 'Cyclone', location_id: 3, severity: 'High', status: 'Active', affected_people: 11200, reported_date: isoOffset(-4), summary: 'Coastal evacuation active across Teknaf and Ukhiya shelters ahead of gale warnings.' },
        { id: 3, title: 'Kurigram Riverbank Flood', type: 'Flood', location_id: 4, severity: 'Moderate', status: 'Active', affected_people: 7400, reported_date: isoOffset(-3), summary: 'Brahmaputra overflow affecting char communities around Chilmari Upazila.' },
        { id: 4, title: 'Feni Post-Monsoon Surge', type: 'Flood', location_id: 5, severity: 'Low', status: 'Resolved', affected_people: 3200, reported_date: isoOffset(-28), summary: 'Water receded; recovery monitoring completed and shelter closed.' }
      ],
      // Sum: occupancy = 930+680+610+360+430+250 = 3,260 | capacity = 1000+800+750+600+700+600 = 4,450 (73%)
      shelters: [
        { id: 1, code: 'SHL-SYL-01', name: 'Sylhet Govt. College Shelter', disaster_id: 1, location_id: 1, capacity: 1000, occupancy: 930, urgency_score: 93, urgency_level: 'Critical', contact: '01711-220101', water_status: 'Low' },
        { id: 2, code: 'SHL-SUN-02', name: 'Sunamganj Model High School', disaster_id: 1, location_id: 2, capacity: 800, occupancy: 680, urgency_score: 85, urgency_level: 'Critical', contact: '01711-220102', water_status: 'Low' },
        { id: 3, code: 'SHL-COX-03', name: 'Teknaf Coastal Cyclone Center', disaster_id: 2, location_id: 3, capacity: 750, occupancy: 610, urgency_score: 81, urgency_level: 'High', contact: '01812-330201', water_status: 'Moderate' },
        { id: 4, code: 'SHL-COX-04', name: 'Ukhiya Community Shelter', disaster_id: 2, location_id: 3, capacity: 600, occupancy: 360, urgency_score: 60, urgency_level: 'Moderate', contact: '01812-330202', water_status: 'Adequate' },
        { id: 5, code: 'SHL-KUR-05', name: 'Chilmari Flood Camp', disaster_id: 3, location_id: 4, capacity: 700, occupancy: 430, urgency_score: 61, urgency_level: 'Moderate', contact: '01913-440301', water_status: 'Moderate' },
        { id: 6, code: 'SHL-SYL-06', name: 'Companiganj Primary School', disaster_id: 1, location_id: 1, capacity: 600, occupancy: 250, urgency_score: 42, urgency_level: 'Low', contact: '01711-220106', water_status: 'Adequate' }
      ],
      item_categories: [
        { id: 1, name: 'Food & Grain', storage_note: 'Dry raised pallets' },
        { id: 2, name: 'Drinking Water', storage_note: 'Cool shaded store' },
        { id: 3, name: 'Medicine & ORS', storage_note: 'Strict expiry audit' },
        { id: 4, name: 'Hygiene & Sanitation', storage_note: 'Moisture sealed' },
        { id: 5, name: 'Shelter & Bedding', storage_note: 'Bulk dry rack' }
      ],
      items: [
        { id: 1, name: 'Miniket Rice', unit: 'kg', category_id: 1 },
        { id: 2, name: 'Red Lentils (Dal)', unit: 'kg', category_id: 1 },
        { id: 3, name: 'Flattened Rice (Chira)', unit: 'kg', category_id: 1 },
        { id: 4, name: 'Bottled Water 2L', unit: 'btl', category_id: 2 },
        { id: 5, name: 'Water Purifying Tablets', unit: 'strip', category_id: 2 },
        { id: 6, name: 'Oral Rehydration Saline (ORS)', unit: 'pack', category_id: 3 },
        { id: 7, name: 'First Aid Trauma Kit', unit: 'kit', category_id: 3 },
        { id: 8, name: 'Hygiene Soap & Sanitizer Set', unit: 'set', category_id: 4 },
        { id: 9, name: 'Heavy Tarpaulin Sheet', unit: 'pcs', category_id: 5 },
        { id: 10, name: 'Thermal Blanket', unit: 'pcs', category_id: 5 }
      ],
      warehouses: [
        { id: 1, code: 'WH-DHK', name: 'Dhaka Central Depot', location_id: 6, capacity_units: 50000, manager: 'Imran Kabir' },
        { id: 2, code: 'WH-SYL', name: 'Sylhet Regional Hub', location_id: 1, capacity_units: 25000, manager: 'Tanvir Ahmed' },
        { id: 3, code: 'WH-CXB', name: 'Chattogram Coastal Depot', location_id: 3, capacity_units: 20000, manager: 'Mahmudul Hasan' }
      ],
      // Exact 16 batches: 1 Expired (BCH-2025-99), 2 Critical (0-7d), 2 Warning (8-30d), 11 Safe (>30d)
      inventory_batches: [
        { id: 1, batch_code: 'BCH-2025-99', item_id: 1, warehouse_id: 2, quantity: 120, initial_qty: 200, received_date: '2025-04-10', expiry_date: '2025-11-15' },
        { id: 2, batch_code: 'BCH-2026-01', item_id: 3, warehouse_id: 2, quantity: 180, initial_qty: 300, received_date: isoOffset(-60), expiry_date: isoOffset(3) },
        { id: 3, batch_code: 'BCH-2026-02', item_id: 6, warehouse_id: 2, quantity: 420, initial_qty: 500, received_date: isoOffset(-90), expiry_date: isoOffset(6) },
        { id: 4, batch_code: 'BCH-2026-03', item_id: 2, warehouse_id: 1, quantity: 350, initial_qty: 400, received_date: isoOffset(-45), expiry_date: isoOffset(15) },
        { id: 5, batch_code: 'BCH-2026-04', item_id: 5, warehouse_id: 3, quantity: 600, initial_qty: 800, received_date: isoOffset(-40), expiry_date: isoOffset(24) },
        { id: 6, batch_code: 'BCH-2026-05', item_id: 1, warehouse_id: 2, quantity: 950, initial_qty: 1200, received_date: isoOffset(-20), expiry_date: isoOffset(95) },
        { id: 7, batch_code: 'BCH-2026-06', item_id: 1, warehouse_id: 1, quantity: 1400, initial_qty: 1500, received_date: isoOffset(-15), expiry_date: isoOffset(180) },
        { id: 8, batch_code: 'BCH-2026-07', item_id: 2, warehouse_id: 2, quantity: 500, initial_qty: 600, received_date: isoOffset(-12), expiry_date: isoOffset(120) },
        { id: 9, batch_code: 'BCH-2026-08', item_id: 4, warehouse_id: 2, quantity: 1200, initial_qty: 1500, received_date: isoOffset(-10), expiry_date: isoOffset(160) },
        { id: 10, batch_code: 'BCH-2026-09', item_id: 4, warehouse_id: 3, quantity: 900, initial_qty: 1000, received_date: isoOffset(-18), expiry_date: isoOffset(210) },
        { id: 11, batch_code: 'BCH-2026-10', item_id: 6, warehouse_id: 1, quantity: 1500, initial_qty: 1600, received_date: isoOffset(-14), expiry_date: isoOffset(280) },
        { id: 12, batch_code: 'BCH-2026-11', item_id: 7, warehouse_id: 1, quantity: 180, initial_qty: 200, received_date: isoOffset(-22), expiry_date: isoOffset(340) },
        { id: 13, batch_code: 'BCH-2026-12', item_id: 8, warehouse_id: 2, quantity: 460, initial_qty: 500, received_date: isoOffset(-11), expiry_date: isoOffset(260) },
        { id: 14, batch_code: 'BCH-2026-13', item_id: 9, warehouse_id: 3, quantity: 320, initial_qty: 400, received_date: isoOffset(-25), expiry_date: isoOffset(500) },
        { id: 15, batch_code: 'BCH-2026-14', item_id: 10, warehouse_id: 1, quantity: 550, initial_qty: 600, received_date: isoOffset(-30), expiry_date: isoOffset(520) },
        { id: 16, batch_code: 'BCH-2026-15', item_id: 3, warehouse_id: 1, quantity: 400, initial_qty: 500, received_date: isoOffset(-8), expiry_date: isoOffset(75) }
      ],
      // Verified Cash Sum = 250,000 + 350,000 + 150,000 = ৳750,000 EXACTLY
      donations: [
        { id: 1, receipt_no: 'RC-DON-2026-001', donor_id: 3, donor_name: 'Tasnim Rahman', type: 'Cash', amount: 250000, status: 'Verified', payment_ref: 'bKash-TXN88120', donated_date: isoOffset(-14), notes: 'Emergency fund for Sylhet flood shelters' },
        { id: 2, receipt_no: 'RC-DON-2026-002', donor_id: 4, donor_name: 'Apex Relief Foundation', type: 'Cash', amount: 350000, status: 'Verified', payment_ref: 'BEFTN-2026-441', donated_date: isoOffset(-9), notes: 'Corporate disaster response grant' },
        { id: 3, receipt_no: 'RC-DON-2026-003', donor_id: 3, donor_name: 'Tasnim Rahman', type: 'Cash', amount: 150000, status: 'Verified', payment_ref: 'Bank-CHQ-9921', donated_date: isoOffset(-4), notes: 'Water purification & medical support' },
        { id: 4, receipt_no: 'RC-DON-2026-004', donor_id: 4, donor_name: 'Apex Relief Foundation', type: 'Goods', amount: 0, status: 'Verified', payment_ref: 'IN-KIND-041', donated_date: isoOffset(-6), notes: '500 kg Miniket Rice delivered to Sylhet Hub' },
        { id: 5, receipt_no: 'RC-DON-2026-005', donor_id: 3, donor_name: 'Tasnim Rahman', type: 'Goods', amount: 0, status: 'Pending', payment_ref: 'IN-KIND-052', donated_date: isoOffset(-1), notes: '200 packs ORS awaiting admin verification' },
        { id: 6, receipt_no: 'RC-DON-2026-006', donor_id: 4, donor_name: 'Apex Relief Foundation', type: 'Cash', amount: 100000, status: 'Pending', payment_ref: 'BEFTN-PENDING-09', donated_date: isoOffset(0), notes: "Cox's Bazar cyclone preparedness fund" }
      ],
      donation_items: [
        { id: 1, donation_id: 4, item_id: 1, quantity: 500, target_warehouse_id: 2, expiry_date: isoOffset(150) },
        { id: 2, donation_id: 5, item_id: 6, quantity: 200, target_warehouse_id: 2, expiry_date: isoOffset(220) }
      ],
      beneficiaries: [
        { id: 1, code: 'BEN-1001', full_name: 'Abdul Karim', shelter_id: 1, nid_last4: '4821', family_size: 5, phone: '01712-991001', registered_date: isoOffset(-6) },
        { id: 2, code: 'BEN-1002', full_name: 'Marium Begum', shelter_id: 1, nid_last4: '7390', family_size: 4, phone: '01712-991002', registered_date: isoOffset(-5) },
        { id: 3, code: 'BEN-1003', full_name: 'Rafiqul Islam', shelter_id: 2, nid_last4: '1154', family_size: 6, phone: '01712-991003', registered_date: isoOffset(-5) },
        { id: 4, code: 'BEN-1004', full_name: 'Shirin Akter', shelter_id: 2, nid_last4: '6623', family_size: 3, phone: '01712-991004', registered_date: isoOffset(-4) },
        { id: 5, code: 'BEN-1005', full_name: 'Kamrul Hasan', shelter_id: 3, nid_last4: '8412', family_size: 5, phone: '01812-991005', registered_date: isoOffset(-4) },
        { id: 6, code: 'BEN-1006', full_name: 'Nasrin Sultana', shelter_id: 4, nid_last4: '3309', family_size: 4, phone: '01812-991006', registered_date: isoOffset(-3) },
        { id: 7, code: 'BEN-1007', full_name: 'Delwar Hossain', shelter_id: 5, nid_last4: '5520', family_size: 6, phone: '01913-991007', registered_date: isoOffset(-3) },
        { id: 8, code: 'BEN-1008', full_name: 'Ruksana Parvin', shelter_id: 6, nid_last4: '9014', family_size: 4, phone: '01711-991008', registered_date: isoOffset(-2) }
      ],
      volunteers: [
        { id: 1, full_name: 'Tanvir Ahmed', phone: '01715-100201', location_id: 1, skill: 'Logistics', status: 'Active' },
        { id: 2, full_name: 'Farhana Yasmin', phone: '01815-100202', location_id: 1, skill: 'Medical Aid', status: 'Active' },
        { id: 3, full_name: 'Mahmudul Hasan', phone: '01915-100203', location_id: 3, skill: 'Rescue Boat', status: 'Active' },
        { id: 4, full_name: 'Nusrat Jahan', phone: '01615-100204', location_id: 4, skill: 'Field Registration', status: 'Active' },
        { id: 5, full_name: 'Imran Kabir', phone: '01515-100205', location_id: 6, skill: 'Warehouse Ops', status: 'Standby' }
      ],
      dispatches: [
        { id: 1, dispatch_code: 'DSP-2026-01', warehouse_id: 2, shelter_id: 1, created_by: 2, dispatch_date: isoOffset(-5), status: 'Delivered', vehicle_no: 'SYL-TRK-104' },
        { id: 2, dispatch_code: 'DSP-2026-02', warehouse_id: 2, shelter_id: 2, created_by: 2, dispatch_date: isoOffset(-3), status: 'Delivered', vehicle_no: 'SYL-TRK-108' },
        { id: 3, dispatch_code: 'DSP-2026-03', warehouse_id: 3, shelter_id: 3, created_by: 2, dispatch_date: isoOffset(-1), status: 'In Transit', vehicle_no: 'CXB-VAN-202' },
        { id: 4, dispatch_code: 'DSP-2026-04', warehouse_id: 1, shelter_id: 5, created_by: 2, dispatch_date: isoOffset(0), status: 'Pending', vehicle_no: 'DHK-TRK-309' }
      ],
      dispatch_items: [
        { id: 1, dispatch_id: 1, batch_id: 2, quantity: 60 },
        { id: 2, dispatch_id: 1, batch_id: 6, quantity: 150 },
        { id: 3, dispatch_id: 2, batch_id: 3, quantity: 80 },
        { id: 4, dispatch_id: 2, batch_id: 9, quantity: 200 },
        { id: 5, dispatch_id: 3, batch_id: 5, quantity: 150 },
        { id: 6, dispatch_id: 4, batch_id: 4, quantity: 50 }
      ],
      // BEN-1001 received Miniket Rice 2 days ago -> attempting another Rice claim triggers trg_prevent_duplicate_aid
      aid_distributions: [
        { id: 1, beneficiary_id: 1, item_id: 1, batch_id: 6, quantity: 10, distributed_date: isoOffset(-2), issued_by: 2, note: 'Weekly family rice pack — Sylhet flood relief' },
        { id: 2, beneficiary_id: 2, item_id: 3, batch_id: 2, quantity: 5, distributed_date: isoOffset(-3), issued_by: 2, note: 'FEFO priority Chira ration' },
        { id: 3, beneficiary_id: 3, item_id: 4, batch_id: 9, quantity: 12, distributed_date: isoOffset(-1), issued_by: 2, note: 'Clean drinking water bottles' },
        { id: 4, beneficiary_id: 5, item_id: 6, batch_id: 3, quantity: 8, distributed_date: isoOffset(-10), issued_by: 5, note: 'ORS medical kit (>7 days ago, eligible again)' },
        { id: 5, beneficiary_id: 7, item_id: 2, batch_id: 4, quantity: 4, distributed_date: isoOffset(-1), issued_by: 5, note: 'Lentils ration pack' }
      ],
      audit_logs: [
        { id: 1, timestamp: tsOffset(-6, 9, 15), actor: 'Abdul Hasib (Coordinator)', trigger_name: 'trg_update_shelter_urgency', severity: 'warning', action: 'URGENCY_RECALCULATED', details: 'Sylhet Govt. College Shelter reached 930/1000 (93%) → marked Critical.' },
        { id: 2, timestamp: tsOffset(-6, 11, 30), actor: 'Md. Mezbaul Islam Manan (Admin)', trigger_name: 'trg_audit_donation_status', severity: 'safe', action: 'DONATION_VERIFIED', details: 'Verified RC-DON-2026-004 (500 kg Miniket Rice) from Apex Relief Foundation and added to stock.' },
        { id: 3, timestamp: tsOffset(-4, 14, 10), actor: 'Md. Mezbaul Islam Manan (Admin)', trigger_name: 'trg_audit_donation_status', severity: 'safe', action: 'DONATION_VERIFIED', details: 'Verified RC-DON-2026-003 (৳150,000) from Tasnim Rahman.' },
        { id: 4, timestamp: tsOffset(-3, 16, 45), actor: 'Abdul Hasib (Coordinator)', trigger_name: 'trg_check_batch_expiry_dispatch', severity: 'critical', action: 'DISPATCH_BLOCKED', details: 'Blocked dispatch of expired batch BCH-2025-99 (expired 2025-11-15).' },
        { id: 5, timestamp: tsOffset(-2, 10, 20), actor: 'Abdul Hasib (Coordinator)', trigger_name: '—', severity: 'info', action: 'AID_DISTRIBUTED', details: 'Issued 10 kg Miniket Rice (BCH-2026-05) to Abdul Karim (BEN-1001).' },
        { id: 6, timestamp: tsOffset(-1, 15, 5), actor: 'Abdul Hasib (Coordinator)', trigger_name: 'trg_prevent_duplicate_aid', severity: 'critical', action: 'DUPLICATE_AID_BLOCKED', details: 'Blocked repeat Miniket Rice claim for Abdul Karim (BEN-1001) inside 7-day rule window.' }
      ]
    };
  }

  return {
    SCHEMA_META,
    createSeedState,
    isoOffset
  };
})();
