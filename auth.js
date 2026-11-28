/**
 * SKYBOOK AUTHENTICATION & SESSION CONTROLLER
 */

const Auth = {
  initNavbar() {
    const user = Api.getUser();
    const navActions = document.getElementById('nav-auth-actions');
    const navLinks = document.getElementById('nav-links-menu');

    if (!navActions) return;

    if (user) {
      const isAdmin = user.role === 'ROLE_ADMIN';
      const initials = user.name ? user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

      navActions.innerHTML = `
        <a href="/notifications.html" class="notif-badge-btn" title="Travel Alerts">
          <i class="fas fa-bell"></i>
          <span class="badge-count" id="nav-unread-count" style="display:none;">0</span>
        </a>
        <div class="user-menu">
          <button class="user-profile-btn" onclick="Auth.toggleUserDropdown()">
            <div class="user-avatar">${initials}</div>
            <span>${user.name || 'User'}</span>
            <i class="fas fa-chevron-down" style="font-size:0.75rem;"></i>
          </button>
          <div class="dropdown-menu" id="user-dropdown-menu">
            <div style="padding:0.75rem 1rem; border-bottom:1px solid var(--border-color);">
              <strong style="display:block; font-size:0.9rem;">${user.name}</strong>
              <small style="color:var(--text-muted);">${user.email}</small>
            </div>
            ${isAdmin ? '<a href="/admin/dashboard.html" class="dropdown-item" style="color:var(--sky-blue); font-weight:700;"><i class="fas fa-shield-alt"></i> Admin Dashboard</a>' : ''}
            <a href="/booking-history.html" class="dropdown-item"><i class="fas fa-ticket-alt"></i> My Trips</a>
            <a href="/travel-dashboard.html" class="dropdown-item"><i class="fas fa-chart-line"></i> Travel Analytics</a>
            <a href="/profile.html" class="dropdown-item"><i class="fas fa-user-cog"></i> Preferences</a>
            <a href="/lost-found.html" class="dropdown-item"><i class="fas fa-luggage-cart"></i> Lost & Found</a>
            <div class="dropdown-divider"></div>
            <a href="#" onclick="Auth.logout()" class="dropdown-item" style="color:var(--status-error);"><i class="fas fa-sign-out-alt"></i> Logout</a>
          </div>
        </div>
      `;

      // Fetch notifications count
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

      // Add Admin Link to Center Nav if Admin
      if (isAdmin && navLinks && !document.getElementById('nav-admin-link')) {
        const li = document.createElement('li');
        li.id = 'nav-admin-link';
        li.innerHTML = `<a href="/admin/dashboard.html" class="nav-link" style="color:var(--accent-cyan); font-weight:700;"><i class="fas fa-cog"></i> Admin</a>`;
        navLinks.appendChild(li);
      }
    } else {
      navActions.innerHTML = `
        <a href="/login.html" class="btn btn-outline btn-sm">Login</a>
        <a href="/register.html" class="btn btn-primary btn-sm">Register</a>
      `;
    }
  },

  toggleUserDropdown() {
    const menu = document.getElementById('user-dropdown-menu');
    if (menu) menu.classList.toggle('show');
  },

  async handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    const btn = document.getElementById('login-submit-btn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
    }

    try {
      const res = await Api.post('/auth/login', { email, password });
      Api.setToken(res.token);
      Api.setUser(res);

      Utils.showToast('Login successful! Welcome back, ' + res.name, 'success');
      setTimeout(() => {
        if (res.role === 'ROLE_ADMIN') {
          window.location.href = 'admin/dashboard.html';
        } else {
          window.location.href = 'index.html';
        }
      }, 800);
    } catch (err) {
      Utils.showToast(err.message || 'Invalid credentials. Please check your email and password.', 'error');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = 'Sign In';
      }
    }
  },

  async handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;

    if (password !== confirmPassword) {
      Utils.showToast('Password confirmation does not match.', 'error');
      return;
    }

    const btn = document.getElementById('reg-submit-btn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
    }

    try {
      const res = await Api.post('/auth/register', { name, email, phone, password, confirmPassword });
      Api.setToken(res.token);
      Api.setUser(res);

      Utils.showToast('Account created successfully! Welcome to SkyBook.', 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 800);
    } catch (err) {
      Utils.showToast(err.message || 'Registration failed. Please try again.', 'error');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = 'Create Account';
      }
    }
  },

  logout() {
    Api.setToken(null);
    Api.setUser(null);
    Utils.showToast('You have been logged out.', 'info');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 500);
  }
};

window.Auth = Auth;

// Global Click listener for dropdowns
document.addEventListener('click', (e) => {
  if (!e.target.closest('.user-menu')) {
    const menu = document.getElementById('user-dropdown-menu');
    if (menu) menu.classList.remove('show');
  }
});

// Auto-init on page load
document.addEventListener('DOMContentLoaded', () => {
  Auth.initNavbar();
});
