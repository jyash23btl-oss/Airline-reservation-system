/**
 * SKYBOOK BOARDING PASS VIEWER
 */

const Boarding = {
  async init() {
    const bookingId = Utils.getParam('bookingId') || 1;
    Utils.showLoader('boarding-pass-area', 'Generating your digital boarding pass...');

    try {
      const passes = await Api.get(`/boarding-passes/booking/${bookingId}`);
      this.renderPasses(Array.isArray(passes) ? passes : [passes]);
    } catch (err) {
      document.getElementById('boarding-pass-area').innerHTML = `
        <div style="text-align:center; padding:3rem; background:#fff; border-radius:var(--radius-lg);">
          <p style="color:var(--status-error);">${err.message}</p>
          <a href="/booking-history.html" class="btn btn-primary btn-sm" style="margin-top:1rem;">My Trips</a>
        </div>
      `;
    }
  },

  renderPasses(passes) {
    const area = document.getElementById('boarding-pass-area');
    area.innerHTML = passes.map((bp, idx) => `
      <div class="boarding-pass-card" style="margin-bottom:2rem;">
        <div class="boarding-pass-header">
          <div>
            <div style="font-size:0.8rem; opacity:0.7; text-transform:uppercase; letter-spacing:1px;">Boarding Pass</div>
            <div style="font-size:1.35rem; font-weight:800;">${bp.passengerName || 'Alex Morgan'}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:0.8rem; opacity:0.7;">Booking Ref</div>
            <div style="font-size:1rem; font-weight:700; color:var(--accent-cyan);">${bp.bookingReference || 'SKY-2026-000101'}</div>
          </div>
        </div>

        <div class="boarding-pass-body">
          <div>
            <!-- Route Info -->
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1.5rem; padding-bottom:1.5rem; border-bottom:1px dashed var(--border-color);">
              <div>
                <div style="font-size:2.5rem; font-weight:900; color:var(--primary-navy);">${bp.departureCode || 'MAA'}</div>
                <div style="color:var(--text-muted);">${bp.departureCity || 'Chennai'}</div>
                <div style="font-size:1.25rem; font-weight:700; margin-top:4px;">${bp.departureTime || '08:00 AM'}</div>
              </div>
              <div style="text-align:center; flex:1; padding:0 1rem;">
                <div style="font-size:1.5rem;">✈</div>
                <div style="font-size:0.8rem; color:var(--text-muted);">${bp.duration || '2h 35m'}</div>
                <div style="height:2px; background:var(--border-color); margin:6px 0;"></div>
                <div style="font-size:0.8rem; color:var(--sky-blue);">${bp.stops === 0 ? 'Non-stop' : '1 Stop'}</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:2.5rem; font-weight:900; color:var(--primary-navy);">${bp.arrivalCode || 'BOM'}</div>
                <div style="color:var(--text-muted);">${bp.arrivalCity || 'Mumbai'}</div>
                <div style="font-size:1.25rem; font-weight:700; margin-top:4px;">${bp.arrivalTime || '10:35 AM'}</div>
              </div>
            </div>

            <!-- Details Grid -->
            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:1rem;">
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Flight</small>
                <strong>${bp.flightNumber || 'SK-101'}</strong>
              </div>
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Seat</small>
                <strong style="color:var(--sky-blue);">${bp.seatNumber || '12A'}</strong>
              </div>
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Class</small>
                <strong>${bp.classType || 'ECONOMY'}</strong>
              </div>
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Gate</small>
                <strong>B${12 + idx}</strong>
              </div>
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Boarding</small>
                <strong>${bp.boardingTime || '07:30 AM'}</strong>
              </div>
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Baggage</small>
                <strong>${bp.baggageWeight || 20} kg</strong>
              </div>
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Travel Date</small>
                <strong>${bp.travelDate || Utils.formatDate(new Date().toISOString())}</strong>
              </div>
              <div>
                <small style="color:var(--text-muted); display:block; font-size:0.75rem; text-transform:uppercase;">Terminal</small>
                <strong>T${idx + 2}</strong>
              </div>
            </div>
          </div>

          <!-- QR Code -->
          <div class="qr-display-box">
            ${bp.qrCodeBase64 ? `<img src="data:image/png;base64,${bp.qrCodeBase64}" alt="Boarding QR Code" style="width:160px; height:160px;">` : `
              <div style="width:160px; height:160px; background:linear-gradient(135deg, var(--primary-navy), var(--sky-blue)); border-radius:var(--radius-md); display:flex; align-items:center; justify-content:center; color:#fff; font-size:3rem; margin:0 auto;">
                <i class="fas fa-qrcode"></i>
              </div>
            `}
            <p style="font-size:0.75rem; color:var(--text-muted); margin-top:0.5rem;">Scan at security & gate</p>
            <div style="font-family:monospace; font-size:0.7rem; color:var(--text-muted); word-break:break-all;">${bp.boardingPassCode || 'SKY-BP-2026-XXXX'}</div>
          </div>
        </div>

        <!-- Actions Footer -->
        <div style="padding:1.25rem 2rem; border-top:1px solid var(--border-color); display:flex; gap:1rem; justify-content:flex-end;">
          <button class="btn btn-outline btn-sm" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="Boarding.downloadPdf(${bp.id || 1})">
            <i class="fas fa-file-pdf"></i> Download PDF
          </button>
          <button class="btn btn-outline btn-sm" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="window.print()">
            <i class="fas fa-print"></i> Print
          </button>
        </div>
      </div>
    `).join('');
  },

  async downloadPdf(boardingPassId) {
    try {
      const token = Api.getToken();
      const response = await fetch(`${window.location.origin.includes('8080') ? '' : 'http://localhost:8080'}/api/boarding-passes/${boardingPassId}/pdf`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (!response.ok) throw new Error('PDF generation failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SkyBook_BoardingPass_${boardingPassId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      Utils.showToast('Boarding pass PDF downloaded!', 'success');
    } catch (err) {
      Utils.showToast('PDF download requires the backend to be running.', 'warning');
    }
  }
};

window.Boarding = Boarding;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('boarding-pass.html')) {
    Boarding.init();
  }
});
