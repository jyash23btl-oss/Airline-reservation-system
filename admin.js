/**
 * SKYBOOK ADMIN PORTAL CONTROLLER
 */

const Admin = {
  async init() {
    const user = Api.getUser();
    if (!user || user.role !== 'ROLE_ADMIN') {
      Utils.showToast('Access denied. Admin only area.', 'error');
      setTimeout(() => window.location.href = '/login.html', 1000);
      return;
    }

    try {
      const overview = await Api.get('/admin/overview');
      this.renderOverview(overview);
    } catch (err) {
      this.renderOverview({
        totalUsers: 3124, todayBookings: 47, pendingIssues: 8,
        liveFlights: 12, revenueToday: 228500
      });
    }
  },

  renderOverview(data) {
    const statsEl = document.getElementById('admin-stats-grid');
    if (!statsEl) return;

    statsEl.innerHTML = `
      <div class="stat-card">
        <div><span class="stat-label">Total Users</span><div class="stat-val">${(data.totalUsers || 0).toLocaleString()}</div></div>
        <div class="stat-icon"><i class="fas fa-users"></i></div>
      </div>
      <div class="stat-card">
        <div><span class="stat-label">Today's Bookings</span><div class="stat-val">${data.todayBookings || 0}</div></div>
        <div class="stat-icon" style="background:#ecfdf5; color:var(--status-success);"><i class="fas fa-ticket-alt"></i></div>
      </div>
      <div class="stat-card">
        <div><span class="stat-label">Live Flights</span><div class="stat-val">${data.liveFlights || 0}</div></div>
        <div class="stat-icon" style="background:#fffbeb; color:var(--accent-gold);"><i class="fas fa-plane"></i></div>
      </div>
      <div class="stat-card">
        <div><span class="stat-label">Today's Revenue</span><div class="stat-val" style="font-size:1.4rem;">${Utils.formatCurrency(data.revenueToday || 0)}</div></div>
        <div class="stat-icon" style="background:#f5f3ff; color:#8b5cf6;"><i class="fas fa-rupee-sign"></i></div>
      </div>
    `;
  },

  async loadFlightsTable() {
    const tbody = document.getElementById('admin-flights-tbody');
    if (!tbody) return;
    try {
      const flights = await Api.get('/admin/flights');
      tbody.innerHTML = (flights || []).map(f => `
        <tr>
          <td>${f.flightNumber}</td>
          <td>${f.airline}</td>
          <td>${f.sourceAirport.code} → ${f.destinationAirport.code}</td>
          <td>${Utils.formatTime(f.departureTime)}</td>
          <td><span class="badge ${f.status === 'ON_TIME' ? 'badge-success' : (f.status === 'DELAYED' ? 'badge-warning' : 'badge-danger')}">${f.status}</span></td>
          <td>${f.availableEconomySeats}</td>
          <td>${Utils.formatCurrency(f.economyPrice)}</td>
          <td>
            <button class="btn btn-outline btn-sm" style="color:var(--sky-blue); border-color:var(--sky-blue);" onclick="Admin.editFlight(${f.id})"><i class="fas fa-edit"></i></button>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="8" style="text-align:center;">No flights found</td></tr>';
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">Could not load flights</td></tr>';
    }
  },

  async loadBookingsTable() {
    const tbody = document.getElementById('admin-bookings-tbody');
    if (!tbody) return;
    try {
      const bookings = await Api.get('/admin/bookings');
      tbody.innerHTML = (bookings || []).map(b => `
        <tr>
          <td><strong>${b.bookingReference}</strong></td>
          <td>${b.userName || 'N/A'}</td>
          <td>${b.flightNumber}</td>
          <td>${Utils.formatDate(b.travelDate)}</td>
          <td>${b.passengers}</td>
          <td><span class="badge ${b.status === 'CONFIRMED' ? 'badge-success' : 'badge-warning'}">${b.status}</span></td>
          <td>${Utils.formatCurrency(b.totalAmount)}</td>
        </tr>
      `).join('') || '<tr><td colspan="7" style="text-align:center;">No bookings found</td></tr>';
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">Could not load bookings</td></tr>';
    }
  },

  editFlight(id) {
    window.location.href = `/admin/flights.html?edit=${id}`;
  }
};

window.Admin = Admin;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('/admin/')) {
    Admin.init();
    if (window.location.pathname.includes('bookings.html')) Admin.loadBookingsTable();
    if (window.location.pathname.includes('flights.html')) Admin.loadFlightsTable();
  }
});
