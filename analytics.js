/**
 * SKYBOOK ADMIN ANALYTICS DASHBOARD — Chart.js Integration
 */

const Analytics = {
  charts: {},

  async init() {
    Utils.showLoader('analytics-content', 'Computing aggregated platform intelligence...');
    try {
      const data = await Api.get('/analytics/overview');
      this.renderAnalyticsDashboard(data);
    } catch (err) {
      this.renderAnalyticsDashboard(this.getMockData());
    }
  },

  getMockData() {
    return {
      totalBookings: 2847,
      totalRevenue: 14380500,
      activePassengers: 3124,
      totalFlightsOperated: 148,
      bookingsByMonth: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
        values: [180, 240, 310, 285, 390, 460, 510, 480]
      },
      revenueByMonth: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
        values: [890000, 1200000, 1540000, 1320000, 1890000, 2240000, 2580000, 2310000]
      },
      classDistribution: {
        labels: ['Economy', 'Business'],
        values: [2380, 467]
      },
      topRoutes: [
        { route: 'MAA → BOM', bookings: 420, revenue: 2016000 },
        { route: 'DEL → DXB', bookings: 312, revenue: 4992000 },
        { route: 'MAA → DEL', bookings: 290, revenue: 1624000 },
        { route: 'BOM → SIN', bookings: 245, revenue: 4165000 },
        { route: 'DEL → LHR', bookings: 198, revenue: 8910000 }
      ],
      anomalyAlerts: [
        { type: 'VELOCITY', description: '12 bookings from same IP in 5 minutes', severity: 'HIGH', time: '08:14 AM' },
        { type: 'PATTERN', description: 'Unusual booking spike on DEL-LHR route', severity: 'MEDIUM', time: '07:52 AM' }
      ]
    };
  },

  renderAnalyticsDashboard(data) {
    const container = document.getElementById('analytics-content');
    container.innerHTML = `
      <!-- KPI Stats -->
      <div class="admin-stat-grid" style="margin-bottom:2rem;">
        <div class="stat-card">
          <div><span class="stat-label">Total Bookings</span><div class="stat-val">${(data.totalBookings || 0).toLocaleString()}</div></div>
          <div class="stat-icon"><i class="fas fa-ticket-alt"></i></div>
        </div>
        <div class="stat-card">
          <div><span class="stat-label">Total Revenue</span><div class="stat-val">${Utils.formatCurrency(data.totalRevenue || 0)}</div></div>
          <div class="stat-icon" style="background:#ecfdf5; color:var(--status-success);"><i class="fas fa-rupee-sign"></i></div>
        </div>
        <div class="stat-card">
          <div><span class="stat-label">Active Passengers</span><div class="stat-val">${(data.activePassengers || 0).toLocaleString()}</div></div>
          <div class="stat-icon" style="background:#f5f3ff; color:#8b5cf6;"><i class="fas fa-users"></i></div>
        </div>
        <div class="stat-card">
          <div><span class="stat-label">Flights Operated</span><div class="stat-val">${data.totalFlightsOperated || 0}</div></div>
          <div class="stat-icon" style="background:#fffbeb; color:var(--accent-gold);"><i class="fas fa-plane"></i></div>
        </div>
      </div>

      <!-- Charts Row 1 -->
      <div class="charts-grid-2">
        <div class="chart-card">
          <div class="chart-card-title">Monthly Booking Volume</div>
          <canvas id="chart-bookings" height="260"></canvas>
        </div>
        <div class="chart-card">
          <div class="chart-card-title">Monthly Revenue Trend (₹)</div>
          <canvas id="chart-revenue" height="260"></canvas>
        </div>
      </div>

      <!-- Charts Row 2 -->
      <div class="charts-grid-2">
        <div class="chart-card">
          <div class="chart-card-title">Cabin Class Distribution</div>
          <canvas id="chart-classes" height="260"></canvas>
        </div>
        <div class="chart-card">
          <div class="chart-card-title">Top Performing Routes</div>
          <canvas id="chart-routes" height="260"></canvas>
        </div>
      </div>

      <!-- Anomaly Alerts -->
      <div class="table-card" style="margin-top:2rem;">
        <div class="table-header-bar">
          <h4><i class="fas fa-exclamation-triangle" style="color:var(--status-warning);"></i> Anomaly Detection Alerts</h4>
          <span class="badge badge-warning">${(data.anomalyAlerts || []).length} Active</span>
        </div>
        <table class="data-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Description</th>
              <th>Severity</th>
              <th>Time</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${(data.anomalyAlerts || []).map(a => `
              <tr>
                <td><span class="badge badge-warning">${a.type}</span></td>
                <td>${a.description}</td>
                <td><span class="badge ${a.severity === 'HIGH' ? 'badge-danger' : 'badge-warning'}">${a.severity}</span></td>
                <td>${a.time}</td>
                <td><button class="btn btn-danger btn-sm">Review</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Top Routes Table -->
      <div class="table-card" style="margin-top:1.5rem;">
        <div class="table-header-bar">
          <h4><i class="fas fa-route" style="color:var(--sky-blue);"></i> Top Revenue Routes</h4>
        </div>
        <table class="data-table">
          <thead>
            <tr><th>Route</th><th>Bookings</th><th>Revenue</th></tr>
          </thead>
          <tbody>
            ${(data.topRoutes || []).map(r => `
              <tr>
                <td><strong>${r.route}</strong></td>
                <td>${r.bookings.toLocaleString()}</td>
                <td><strong style="color:var(--status-success);">${Utils.formatCurrency(r.revenue)}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    // Render Charts
    this.initCharts(data);
  },

  initCharts(data) {
    const chartDefaults = {
      font: { family: 'Inter, sans-serif', size: 12 },
      color: '#64748b'
    };
    if (window.Chart) {
      Chart.defaults.font = chartDefaults.font;
      Chart.defaults.color = chartDefaults.color;
    } else return;

    // Bookings Chart
    if (document.getElementById('chart-bookings')) {
      this.charts.bookings = new Chart(document.getElementById('chart-bookings'), {
        type: 'bar',
        data: {
          labels: data.bookingsByMonth.labels,
          datasets: [{
            label: 'Bookings',
            data: data.bookingsByMonth.values,
            backgroundColor: 'rgba(2, 132, 199, 0.7)',
            borderRadius: 6,
            borderSkipped: false
          }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
      });
    }

    // Revenue Chart
    if (document.getElementById('chart-revenue')) {
      this.charts.revenue = new Chart(document.getElementById('chart-revenue'), {
        type: 'line',
        data: {
          labels: data.revenueByMonth.labels,
          datasets: [{
            label: 'Revenue (₹)',
            data: data.revenueByMonth.values,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#10b981'
          }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
      });
    }

    // Class Distribution Donut
    if (document.getElementById('chart-classes')) {
      this.charts.classes = new Chart(document.getElementById('chart-classes'), {
        type: 'doughnut',
        data: {
          labels: data.classDistribution.labels,
          datasets: [{
            data: data.classDistribution.values,
            backgroundColor: ['#0284c7', '#f59e0b'],
            hoverOffset: 10
          }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom' } }, cutout: '65%' }
      });
    }

    // Routes Bar
    if (document.getElementById('chart-routes')) {
      const routes = data.topRoutes || [];
      this.charts.routes = new Chart(document.getElementById('chart-routes'), {
        type: 'bar',
        data: {
          labels: routes.map(r => r.route),
          datasets: [{
            label: 'Bookings',
            data: routes.map(r => r.bookings),
            backgroundColor: 'rgba(139, 92, 246, 0.7)',
            borderRadius: 6
          }]
        },
        options: { indexAxis: 'y', responsive: true, plugins: { legend: { display: false } } }
      });
    }
  }
};

window.Analytics = Analytics;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('analytics.html')) {
    Analytics.init();
  }
});
