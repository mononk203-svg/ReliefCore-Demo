/* ReliefCore Chart.js Renderers (Theme-aware Dark/Light colors)
 *Gracefully handles environments where Chart.js CDN is unreachable (offline mode).
 */

window.ReliefCoreCharts = (function () {
  const instances = {};

  function destroyAll() {
    Object.keys(instances).forEach(k => {
      try { instances[k].destroy(); } catch {}
      delete instances[k];
    });
  }

  function palette() {
    const isLight = document.documentElement.classList.contains('light');
    return {
      text: isLight ? '#334155' : '#cbd5e1',
      muted: isLight ? '#64748b' : '#94a3b8',
      grid: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.12)',
      teal: isLight ? '#0d9488' : '#14b8a6',
      tealSoft: isLight ? 'rgba(13,148,136,0.22)' : 'rgba(20,184,166,0.22)',
      navy: isLight ? '#0f172a' : '#38bdf8',
      amber: '#f59e0b',
      red: '#ef4444',
      darkRed: '#991b1b'
    };
  }

  function renderDashboardCharts() {
    destroyAll();
    if (typeof Chart === 'undefined') {
      document.querySelectorAll('[data-chart-fallback]').forEach(el => {
        el.innerHTML = '<div class="text-xs rc-muted p-6 text-center">Chart.js CDN unavailable offline — numerical KPIs and tables remain fully functional.</div>';
      });
      return;
    }

    const db = window.ReliefCoreDB;
    const state = db.getState();
    const p = palette();

    // 1. Shelter Occupancy vs Capacity Bar Chart
    const shelterCanvas = document.getElementById('chartShelters');
    if (shelterCanvas) {
      const labels = state.shelters.map(s => s.code.replace('SHL-', ''));
      const occ = state.shelters.map(s => s.occupancy);
      const cap = state.shelters.map(s => s.capacity);
      instances.shelters = new Chart(shelterCanvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Current Occupancy',
              data: occ,
              backgroundColor: state.shelters.map(s =>
                s.urgency_level === 'Critical' ? p.red : s.urgency_level === 'High' ? p.amber : p.teal
              ),
              borderRadius: 6
            },
            {
              label: 'Max Capacity',
              data: cap,
              backgroundColor: document.documentElement.classList.contains('light') ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.2)',
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: p.text, boxWidth: 12, font: { size: 11 } } }
          },
          scales: {
            x: { ticks: { color: p.muted, font: { size: 11 } }, grid: { display: false } },
            y: { ticks: { color: p.muted, font: { size: 11 } }, grid: { color: p.grid } }
          }
        }
      });
    }

    // 2. FEFO Inventory Health Doughnut Chart
    const fefoCanvas = document.getElementById('chartFefo');
    if (fefoCanvas) {
      const f = db.getFefoSummary();
      instances.fefo = new Chart(fefoCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Expired', 'Critical (≤7d)', 'Warning (8–30d)', 'Safe (>30d)'],
          datasets: [{
            data: [f.Expired, f.Critical, f.Warning, f.Safe],
            backgroundColor: [p.darkRed, p.red, p.amber, p.teal],
            borderWidth: 2,
            borderColor: document.documentElement.classList.contains('light') ? '#ffffff' : '#111c33'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '66%',
          plugins: {
            legend: { position: 'bottom', labels: { color: p.text, boxWidth: 11, font: { size: 11 }, padding: 12 } }
          }
        }
      });
    }

    // 3. Donations Bar Chart (Verified vs Pending)
    const donCanvas = document.getElementById('chartDonations');
    if (donCanvas) {
      const cashDonations = state.donations.filter(d => d.type === 'Cash').slice(-6);
      instances.donations = new Chart(donCanvas, {
        type: 'bar',
        data: {
          labels: cashDonations.map(d => d.receipt_no.replace('RC-DON-2026-', '#')),
          datasets: [{
            label: 'Cash Donations (৳ BDT)',
            data: cashDonations.map(d => Number(d.amount)),
            backgroundColor: cashDonations.map(d => d.status === 'Verified' ? p.teal : p.amber),
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: p.text, boxWidth: 12, font: { size: 11 } } }
          },
          scales: {
            x: { ticks: { color: p.muted, font: { size: 11 } }, grid: { display: false } },
            y: {
              ticks: {
                color: p.muted,
                font: { size: 11 },
                callback: v => '৳' + (v >= 1000 ? (v / 1000) + 'k' : v)
              },
              grid: { color: p.grid }
            }
          }
        }
      });
    }
  }

  return { renderDashboardCharts, destroyAll };
})();
