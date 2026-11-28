/**
 * SKYBOOK INTERACTIVE SEAT MAP CONTROLLER
 */

const Seats = {
  seats: [],
  recommendedIds: new Set(),
  currentPassengerIndex: 0,

  async loadAndRender(flightId, travelClass, preferences = {}) {
    const canvas = document.getElementById('interactive-seatmap-canvas');
    if (!canvas) return;

    try {
      const seats = await Api.get(`/seats/flight/${flightId}?class=${travelClass}`);
      this.seats = seats || [];
    } catch (e) {
      this.seats = this.generateMockSeats(travelClass);
    }

    try {
      const recs = await Api.post(`/seats/recommendations`, {
        flightId, travelClass, preferences,
        passengerCount: Booking ? Booking.passengerCount : 1
      });
      if (recs && recs.recommendedSeatIds) {
        this.recommendedIds = new Set(recs.recommendedSeatIds);
        const banner = document.getElementById('rec-banner-desc');
        if (banner) banner.textContent = recs.rationale || 'Top-scored seats highlighted for your preferences.';
      }
    } catch (e) {}

    this.render(travelClass);
  },

  render(travelClass) {
    const canvas = document.getElementById('interactive-seatmap-canvas');
    if (!canvas || !this.seats.length) return;

    const businessSeats = this.seats.filter(s => s.seatClass === 'BUSINESS');
    const economySeats = this.seats.filter(s => s.seatClass === 'ECONOMY');

    const getRowGroups = (seatList) => {
      const rows = {};
      seatList.forEach(s => {
        const match = s.seatNumber.match(/^(\d+)([A-F])$/);
        if (match) {
          const row = match[1];
          if (!rows[row]) rows[row] = [];
          rows[row].push(s);
        }
      });
      return rows;
    };

    const renderRow = (row, seats) => {
      const abc = seats.filter(s => ['A','B','C'].includes(s.seatNumber.slice(-1)));
      const def = seats.filter(s => ['D','E','F'].includes(s.seatNumber.slice(-1)));

      const renderSeat = (s) => {
        if (!s) return '';
        const occupied = s.status === 'OCCUPIED';
        const selected = Booking && Booking.selectedSeats.find(sel => sel.seatId === s.id);
        const recommended = this.recommendedIds.has(s.id);
        let cls = 'seat-btn';
        if (occupied) cls += ' occupied';
        else if (selected) cls += ' selected';
        else if (recommended) cls += ' recommended';
        const label = s.seatNumber.slice(-1);
        return `<button class="${cls}" title="${s.seatNumber} • ${s.seatType}" onclick="Seats.selectSeat(${s.id}, '${s.seatNumber}', '${s.seatType}', '${s.seatClass}')" ${occupied ? 'disabled' : ''}>${label}</button>`;
      };

      return `
        <div class="seat-row">
          <span class="row-num">${row}</span>
          <div class="seat-col-group">${abc.sort((a,b) => a.seatNumber.localeCompare(b.seatNumber)).map(renderSeat).join('')}</div>
          <div class="seat-aisle-space"></div>
          <div class="seat-col-group">${def.sort((a,b) => a.seatNumber.localeCompare(b.seatNumber)).map(renderSeat).join('')}</div>
        </div>
      `;
    };

    const bizRows = getRowGroups(businessSeats);
    const ecoRows = getRowGroups(economySeats);

    canvas.innerHTML = `
      <div class="airplane-fuselage">
        <div class="cockpit-header">✈ COCKPIT — FORWARD CABIN</div>

        ${Object.keys(bizRows).length > 0 ? `
          <div class="cabin-section">
            <div class="cabin-section-title" style="color:var(--accent-gold);">Business Class</div>
            ${Object.entries(bizRows).map(([row, seats]) => renderRow(row, seats)).join('')}
          </div>
          <div style="height:1.5rem; border-top:2px dashed #94a3b8; margin:0.75rem 0; text-align:center; padding-top:0.35rem; font-size:0.75rem; color:var(--text-muted); letter-spacing:1px;">CABIN DIVIDER</div>
        ` : ''}

        <div class="cabin-section">
          <div class="cabin-section-title">Economy Class</div>
          <!-- Header Row -->
          <div class="seat-row" style="margin-bottom:0.75rem;">
            <span class="row-num"></span>
            <div class="seat-col-group">
              ${['A','B','C'].map(col => `<div style="width:38px; text-align:center; font-size:0.75rem; font-weight:700; color:var(--text-muted);">${col}</div>`).join('')}
            </div>
            <div class="seat-aisle-space"></div>
            <div class="seat-col-group">
              ${['D','E','F'].map(col => `<div style="width:38px; text-align:center; font-size:0.75rem; font-weight:700; color:var(--text-muted);">${col}</div>`).join('')}
            </div>
          </div>
          ${Object.entries(ecoRows).map(([row, seats]) => renderRow(row, seats)).join('')}
        </div>

        <div class="cockpit-header" style="margin-top:1.5rem; margin-bottom:0;">✈ REAR EXIT DOORS</div>
      </div>

      <!-- Legend -->
      <div class="seatmap-legend">
        <div class="legend-item"><div class="legend-box" style="background:#fff; border:1.5px solid var(--border-color);"></div> Available</div>
        <div class="legend-item"><div class="legend-box" style="background:var(--sky-blue);"></div> Selected</div>
        <div class="legend-item"><div class="legend-box" style="background:#ecfeff; border:2px solid var(--accent-cyan);"></div> Recommended ★</div>
        <div class="legend-item"><div class="legend-box" style="background:#e2e8f0;"></div> Occupied</div>
      </div>
    `;
  },

  selectSeat(seatId, seatNumber, seatType, seatClass) {
    if (!Booking) return;
    const passengerIdx = this.currentPassengerIndex;

    // Remove existing seat for this passenger
    Booking.selectedSeats = Booking.selectedSeats.filter(s => s.passengerIndex !== passengerIdx);
    Booking.selectedSeats.push({ passengerIndex: passengerIdx, seatId, seatNumber, seatType, seatClass });

    // Advance to next unassigned passenger
    const nextUnassigned = Booking.passengers.findIndex((_, idx) =>
      !Booking.selectedSeats.find(s => s.passengerIndex === idx)
    );
    this.currentPassengerIndex = nextUnassigned >= 0 ? nextUnassigned : 0;

    Utils.showToast(`Seat ${seatNumber} assigned to ${Booking.passengers[passengerIdx].name || 'Passenger ' + (passengerIdx+1)}`, 'success', 2000);
    this.render(seatClass);

    // Refresh passenger assignment panel
    const assignPanel = document.querySelector('.seat-assignments-panel');
    if (assignPanel) Booking.renderStep4SeatSelection(document.getElementById('booking-content-area'));
  },

  generateMockSeats(travelClass) {
    const seats = [];
    if (travelClass !== 'ECONOMY') {
      for (let r = 1; r <= 2; r++) {
        ['A','C','D','F'].forEach(col => {
          seats.push({ id: r*10 + col.charCodeAt(0), seatNumber: `${r}${col}`, seatClass: 'BUSINESS', seatType: (col==='A'||col==='F') ? 'WINDOW' : 'AISLE', status: 'AVAILABLE' });
        });
      }
    }
    for (let r = 3; r <= 15; r++) {
      ['A','B','C','D','E','F'].forEach((col, ci) => {
        const occ = (r===6 && ci<2) || (r===9 && ci===3);
        seats.push({
          id: r*10+ci, seatNumber: `${r}${col}`, seatClass: 'ECONOMY',
          seatType: (col==='A'||col==='F') ? 'WINDOW' : ((col==='C'||col==='D') ? 'AISLE' : 'MIDDLE'),
          hasExtraLegroom: (r===3||r===12), quietZone: r<=6, nearExit: r===12,
          status: occ ? 'OCCUPIED' : 'AVAILABLE'
        });
      });
    }
    return seats;
  }
};

window.Seats = Seats;
