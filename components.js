/**
 * SKYBOOK COMMON UI COMPONENTS
 * Dynamic Header / Navbar & Footer renderer with session handling and relative link routing
 */

const Components = {
  getCurrentPage() {
    const path = window.location.pathname;
    const page = path.split('/').pop().split('?')[0];
    return page || 'index.html';
  },

  renderNavbar() {
    const navContainer = document.getElementById('app-navbar') || document.querySelector('.navbar');
    if (!navContainer) return;

    const currentPage = this.getCurrentPage();
    const user = typeof Api !== 'undefined' ? Api.getUser() : null;
    const isAdmin = user && user.role === 'ROLE_ADMIN';
    const initials = user && user.name ? user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

    navContainer.className = 'navbar';
    navContainer.innerHTML = `
      <div class="container nav-container">
        <a href="index.html" class="brand-logo">
          <i class="fas fa-paper-plane"></i>
          SkyBook
        </a>
        <button class="mobile-nav-toggle" id="mobile-nav-toggle" aria-label="Toggle Navigation" onclick="Components.toggleMobileNav()">
          <i class="fas fa-bars"></i>
        </button>
        <ul class="nav-links" id="nav-links-menu">
          <li><a href="index.html" class="nav-link ${currentPage === 'index.html' || currentPage === '' ? 'active' : ''}">Home</a></li>
          <li><a href="flights.html" class="nav-link ${currentPage === 'flights.html' ? 'active' : ''}">Flights</a></li>
          <li><a href="compare.html" class="nav-link ${currentPage === 'compare.html' ? 'active' : ''}">Compare</a></li>
          <li><a href="booking-history.html" class="nav-link ${currentPage === 'booking-history.html' ? 'active' : ''}">My Trips</a></li>
          <li><a href="notifications.html" class="nav-link ${currentPage === 'notifications.html' ? 'active' : ''}">Alerts</a></li>
          <li><a href="lost-found.html" class="nav-link ${currentPage === 'lost-found.html' ? 'active' : ''}">Lost & Found</a></li>
          <li><a href="verify-boarding.html" class="nav-link ${currentPage === 'verify-boarding.html' ? 'active' : ''}">Verify Pass</a></li>
          ${isAdmin ? `<li><a href="admin/dashboard.html" class="nav-link" style="color:var(--accent-cyan); font-weight:700;"><i class="fas fa-cog"></i> Admin</a></li>` : ''}
        </ul>
        <div class="nav-actions" id="nav-auth-actions">
          ${user ? `
            <a href="notifications.html" class="notif-badge-btn" title="Travel Alerts">
              <i class="fas fa-bell"></i>
              <span class="badge-count" id="nav-unread-count" style="display:none;">0</span>
            </a>
            <div class="user-menu">
              <button class="user-profile-btn" onclick="Components.toggleUserDropdown(event)">
                <div class="user-avatar">${initials}</div>
                <span>${user.name || 'User'}</span>
                <i class="fas fa-chevron-down" style="font-size:0.75rem;"></i>
              </button>
              <div class="dropdown-menu" id="user-dropdown-menu">
                <div style="padding:0.75rem 1rem; border-bottom:1px solid var(--border-color);">
                  <strong style="display:block; font-size:0.9rem;">${user.name || 'Traveler'}</strong>
                  <small style="color:var(--text-muted);">${user.email || ''}</small>
                </div>
                ${isAdmin ? '<a href="admin/dashboard.html" class="dropdown-item" style="color:var(--sky-blue); font-weight:700;"><i class="fas fa-shield-alt"></i> Admin Dashboard</a>' : ''}
                <a href="booking-history.html" class="dropdown-item"><i class="fas fa-ticket-alt"></i> My Trips</a>
                <a href="lost-found.html" class="dropdown-item"><i class="fas fa-luggage-cart"></i> Lost & Found</a>
                <a href="notifications.html" class="dropdown-item"><i class="fas fa-bell"></i> Alerts & Notifications</a>
                <div class="dropdown-divider"></div>
                <a href="#" onclick="Auth.logout(); return false;" class="dropdown-item" style="color:var(--status-error);"><i class="fas fa-sign-out-alt"></i> Logout</a>
              </div>
            </div>
          ` : `
            <a href="login.html" class="btn btn-outline btn-sm">Login</a>
            <a href="register.html" class="btn btn-primary btn-sm">Register</a>
          `}
        </div>
      </div>
    `;

    if (user && typeof Api !== 'undefined') {
      Api.get('/notifications/unread-count')
        .then(res => {
          if (res && res.unreadCount > 0) {
            const badge = document.getElementById('nav-unread-count');
            if (badge) {
              badge.textContent = res.unreadCount;
              badge.style.display = 'flex';
            }
          }
        })
        .catch(() => {});
    }
  },

  toggleMobileNav() {
    const menu = document.getElementById('nav-links-menu');
    if (menu) menu.classList.toggle('open');
  },

  toggleUserDropdown(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('user-dropdown-menu');
    if (menu) menu.classList.toggle('show');
  },

  renderFooter() {
    let footerContainer = document.getElementById('app-footer') || document.querySelector('.footer');
    if (!footerContainer) {
      footerContainer = document.createElement('footer');
      footerContainer.className = 'footer';
      footerContainer.id = 'app-footer';
      document.body.appendChild(footerContainer);
    } else {
      footerContainer.className = 'footer';
    }

    footerContainer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <h3><i class="fas fa-paper-plane" style="color:var(--accent-cyan);"></i> SkyBook</h3>
            <p>Smart Airline Reservation & Passenger Assistance Platform. AI-powered seat allocation, fare predictions, digital QR boarding passes, and instant rebooking assistance.</p>
          </div>
          <div class="footer-col">
            <h4>Book</h4>
            <ul>
              <li><a href="flights.html">Search Flights</a></li>
              <li><a href="compare.html">Compare Flights</a></li>
              <li><a href="booking-history.html">My Bookings</a></li>
              <li><a href="rebooking.html">Rebooking</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Assistance</h4>
            <ul>
              <li><a href="notifications.html">Travel Alerts</a></li>
              <li><a href="lost-found.html">Lost & Found</a></li>
              <li><a href="verify-boarding.html">Verify Boarding</a></li>
              <li><a href="boarding-pass.html">Boarding Pass</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>Account</h4>
            <ul>
              <li><a href="login.html">Login</a></li>
              <li><a href="register.html">Register</a></li>
              <li><a href="booking-history.html">My Profile</a></li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>About</h4>
            <ul>
              <li><a href="index.html#features">Technology Stack</a></li>
              <li><a href="index.html#features">Architecture</a></li>
              <li><a href="index.html#features">Security Policy</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© 2026 SkyBook Platform. Smart Airline Reservation & Passenger Assistance Platform.</span>
          <div style="display:flex; gap:1rem; flex-wrap:wrap;">
            <span><i class="fas fa-lock" style="color:var(--accent-cyan);"></i> BCrypt Secured</span>
            <span><i class="fas fa-database" style="color:var(--accent-cyan);"></i> MySQL 8+</span>
            <span><i class="fab fa-java" style="color:var(--accent-cyan);"></i> Spring Boot 3.2</span>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    this.renderNavbar();
    this.renderFooter();

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.user-menu')) {
        const menu = document.getElementById('user-dropdown-menu');
        if (menu) menu.classList.remove('show');
      }
    });
  }
};

window.Components = Components;

document.addEventListener('DOMContentLoaded', () => {
  Components.init();
});
