/**
 * SKYBOOK UI UTILITIES
 * Toast alerts, currency/date formatting, and DOM helpers
 */

const Utils = {
  showToast(message, type = 'info', duration = 4000) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'fa-info-circle';
    if (type === 'success') icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-triangle';
    if (type === 'warning') icon = 'fa-exclamation-circle';

    toast.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <i class="fas ${icon}" style="font-size:1.2rem; color:var(--${type === 'info' ? 'sky-blue' : (type === 'success' ? 'status-success' : 'status-error')});"></i>
        <div>
          <strong style="display:block; font-size:0.85rem; text-transform:capitalize;">${type}</strong>
          <span style="font-size:0.875rem; color:var(--text-main);">${message}</span>
        </div>
      </div>
      <button style="background:none; border:none; color:var(--text-muted); cursor:pointer; font-size:1rem;" onclick="this.parentElement.remove()">&times;</button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentElement) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }
    }, duration);
  },

  formatCurrency(amount) {
    if (amount == null) return '₹0';
    return '₹' + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  },

  formatTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  },

  formatDateTime(dateStr) {
    if (!dateStr) return '';
    return `${this.formatDate(dateStr)} • ${this.formatTime(dateStr)}`;
  },

  showLoader(containerId, text = 'Loading data...') {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = `
      <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding:3rem; gap:1rem;">
        <i class="fas fa-spinner fa-spin" style="font-size:2.5rem; color:var(--sky-blue);"></i>
        <p style="color:var(--text-muted); font-weight:600;">${text}</p>
      </div>
    `;
  },

  getParam(param) {
    const params = new URLSearchParams(window.location.search);
    return params.get(param);
  }
};

window.Utils = Utils;
