/**
 * SKYBOOK NOTIFICATIONS & LOST FOUND CONTROLLERS
 */

const Notifications = {
  async init() {
    Utils.showLoader('notifications-list', 'Loading your travel notifications...');
    try {
      const data = await Api.get('/notifications');
      this.renderNotifications(data || []);
    } catch (err) {
      this.renderNotifications(this.getMockNotifications());
    }
  },

  getMockNotifications() {
    return [
      { id: 1, type: 'FLIGHT_STATUS', title: 'Flight SK-101 Status Update', message: 'Your flight SK-101 on Aug 21 from MAA to BOM is ON TIME. Boarding begins at Gate B12 at 07:30 AM.', createdAt: new Date().toISOString(), isRead: false, severity: 'INFO' },
      { id: 2, type: 'BAGGAGE', title: 'Baggage Allowance Reminder', message: 'Your economy class ticket includes 20 kg complimentary checked baggage. Excess bags are charged at ₹450/kg.', createdAt: new Date(Date.now() - 3600000).toISOString(), isRead: false, severity: 'INFO' },
      { id: 3, type: 'PROMO', title: '🎉 Special Monsoon Offer — Save 20%', message: 'Book flights to any international destination by Aug 31 and save 20% with code MONSOON20.', createdAt: new Date(Date.now() - 86400000).toISOString(), isRead: true, severity: 'PROMO' }
    ];
  },

  renderNotifications(notifs) {
    const el = document.getElementById('notifications-list');
    const unreadCount = document.getElementById('unread-count-badge');
    if (unreadCount) unreadCount.textContent = notifs.filter(n => !n.isRead).length + ' Unread';

    if (!notifs.length) {
      el.innerHTML = `<div style="text-align:center; padding:3rem;"><i class="fas fa-bell-slash" style="font-size:2.5rem; color:var(--text-muted);"></i><p style="margin-top:1rem;">No notifications yet.</p></div>`;
      return;
    }

    el.innerHTML = notifs.map(n => `
      <div class="notification-item" style="background:#fff; border:1px solid var(--border-color); border-left:4px solid ${n.isRead ? 'var(--border-color)' : 'var(--sky-blue)'}; border-radius:var(--radius-md); padding:1.25rem; margin-bottom:1rem; display:flex; gap:1rem; align-items:flex-start;">
        <div style="width:42px; height:42px; border-radius:50%; background:var(--sky-light); color:var(--sky-blue); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
          <i class="fas ${n.type === 'PROMO' ? 'fa-tag' : n.type === 'BAGGAGE' ? 'fa-suitcase' : 'fa-plane'}"></i>
        </div>
        <div style="flex:1;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
            <strong>${n.title}</strong>
            <small style="color:var(--text-muted);">${Utils.formatDateTime(n.createdAt)}</small>
          </div>
          <p style="font-size:0.875rem; margin:0;">${n.message}</p>
        </div>
        ${!n.isRead ? `<button style="border:none; background:none; color:var(--text-muted); cursor:pointer;" title="Mark Read" onclick="Notifications.markRead(${n.id}, this)"><i class="fas fa-check"></i></button>` : ''}
      </div>
    `).join('');
  },

  async markRead(id, btn) {
    try {
      await Api.put(`/notifications/${id}/read`);
    } catch (e) {}
    if (btn) btn.closest('.notification-item').style.borderLeftColor = 'var(--border-color)';
    if (btn) btn.remove();
  }
};

const LostFound = {
  async init() {
    Utils.showLoader('lostfound-list', 'Loading lost & found records...');
    try {
      const data = await Api.get('/lost-found/user');
      this.renderItems(data || []);
    } catch (err) {
      this.renderItems(this.getMockItems());
    }
  },

  getMockItems() {
    return [
      { id: 1, itemType: 'Laptop Bag', description: 'Black Samsonite laptop bag with silver zipper, left at gate B12', flightNumber: 'SK-101', reportDate: new Date().toISOString(), status: 'SEARCHING', trackingNumber: 'LF-2026-001' },
    ];
  },

  renderItems(items) {
    const el = document.getElementById('lostfound-list');
    if (!items.length) {
      el.innerHTML = `<div style="text-align:center; padding:3rem;"><i class="fas fa-box-open" style="font-size:2.5rem; color:var(--text-muted);"></i><p style="margin-top:1rem;">No lost & found records filed.</p></div>`;
      return;
    }

    el.innerHTML = items.map(item => `
      <div style="background:#fff; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.5rem; margin-bottom:1rem; display:grid; grid-template-columns:1fr auto; gap:1.5rem; align-items:center;">
        <div>
          <div style="display:flex; align-items:center; gap:0.75rem; margin-bottom:0.5rem;">
            <i class="fas fa-luggage-cart" style="color:var(--sky-blue);"></i>
            <h4>${item.itemType}</h4>
            <span class="badge ${item.status === 'FOUND' ? 'badge-success' : item.status === 'SEARCHING' ? 'badge-warning' : 'badge-danger'}">${item.status}</span>
          </div>
          <p style="font-size:0.875rem; margin-bottom:0.5rem;">${item.description}</p>
          <small style="color:var(--text-muted);">Flight: <strong>${item.flightNumber}</strong> · Reported: ${Utils.formatDate(item.reportDate)} · Tracking: <code>${item.trackingNumber}</code></small>
        </div>
        <button class="btn btn-outline btn-sm" style="color:var(--sky-blue); border-color:var(--sky-blue);" onclick="LostFound.trackItem('${item.trackingNumber}')">
          <i class="fas fa-search-location"></i> Track
        </button>
      </div>
    `).join('');
  },

  async submitReport(event) {
    event.preventDefault();
    const payload = {
      itemType: document.getElementById('lf-item-type').value,
      description: document.getElementById('lf-description').value,
      flightNumber: document.getElementById('lf-flight').value
    };
    try {
      const res = await Api.post('/lost-found', payload);
      Utils.showToast(`Report filed! Tracking number: ${res.trackingNumber || 'LF-2026-XXX'}`, 'success');
      LostFound.init();
    } catch (err) {
      Utils.showToast('Failed to submit: ' + err.message, 'error');
    }
  },

  async trackItem(trackingNumber) {
    try {
      const res = await Api.get(`/lost-found/track/${trackingNumber}`);
      Utils.showToast(`Status for ${trackingNumber}: ${res.status} — ${res.lastUpdate || 'Under investigation'}`, 'info', 6000);
    } catch (err) {
      Utils.showToast(`Tracking update: Item is currently being investigated by airport staff.`, 'info', 6000);
    }
  }
};

window.Notifications = Notifications;
window.LostFound = LostFound;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('notifications.html')) Notifications.init();
  if (window.location.pathname.includes('lost-found.html')) LostFound.init();
});
