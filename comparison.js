/**
 * SKYBOOK FLIGHT COMPARISON CONTROLLER
 */

const Comparison = {
  async init() {
    const idsParam = Utils.getParam('ids');
    if (!idsParam) {
      document.getElementById('comparison-container').innerHTML = `
        <div style="text-align:center; padding:3rem; background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color);">
          <i class="fas fa-columns" style="font-size:3rem; color:var(--text-muted); margin-bottom:1rem;"></i>
          <h3>No Flights Selected for Comparison</h3>
          <p>Please search for flights and select 2 to 4 flights to compare them side by side.</p>
          <a href="flights.html" class="btn btn-primary btn-sm" style="margin-top:1rem;">Search Flights</a>
        </div>
      `;
      return;
    }

    const ids = idsParam.split(',').map(id => parseInt(id.trim())).filter(Boolean);
    if (ids.length < 2) {
      Utils.showToast('Please select at least 2 flights to compare.', 'warning');
    }

    Utils.showLoader('comparison-container', 'Computing side-by-side suitability matrix...');

    try {
      const res = await Api.post('/flights/compare', { flightIds: ids });
      this.renderComparison(res);
    } catch (err) {
      document.getElementById('comparison-container').innerHTML = `
        <div style="text-align:center; padding:3rem; background:#fff; border-radius:var(--radius-lg);">
          <p style="color:var(--status-error);">${err.message}</p>
          <a href="flights.html" class="btn btn-primary btn-sm" style="margin-top:1rem;">Back to Flight Search</a>
        </div>
      `;
    }
  },

  renderComparison(data) {
    const container = document.getElementById('comparison-container');
    const { flights, bestPriceFlightId, fastestFlightId, bestComfortFlightId, bestOverallFlightId } = data;

    container.innerHTML = `
      <!-- Winner Highlights Cards -->
      <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:1.25rem; margin-bottom:2.5rem;">
        <div class="stat-card" style="border-top:4px solid var(--sky-blue);">
          <div>
            <span class="stat-label">Best Overall Choice</span>
            <div class="stat-val" style="font-size:1.2rem; color:var(--sky-blue);">
              ${flights.find(f => f.id === bestOverallFlightId)?.airline || 'SkyLink'} (${flights.find(f => f.id === bestOverallFlightId)?.flightNumber || 'SK-101'})
            </div>
            <small style="color:var(--text-muted);">Highest suitability score</small>
          </div>
          <div class="stat-icon" style="background:#e0f2fe; color:var(--sky-blue);"><i class="fas fa-crown"></i></div>
        </div>

        <div class="stat-card" style="border-top:4px solid var(--status-success);">
          <div>
            <span class="stat-label">Lowest Base Fare</span>
            <div class="stat-val" style="font-size:1.2rem; color:var(--status-success);">
              ${Utils.formatCurrency(flights.find(f => f.id === bestPriceFlightId)?.economyPrice)}
            </div>
            <small style="color:var(--text-muted);">${flights.find(f => f.id === bestPriceFlightId)?.airline}</small>
          </div>
          <div class="stat-icon" style="background:var(--status-success-bg); color:var(--status-success);"><i class="fas fa-tag"></i></div>
        </div>

        <div class="stat-card" style="border-top:4px solid #8b5cf6;">
          <div>
            <span class="stat-label">Shortest Travel Time</span>
            <div class="stat-val" style="font-size:1.2rem; color:#8b5cf6;">
              ${flights.find(f => f.id === fastestFlightId)?.duration}
            </div>
            <small style="color:var(--text-muted);">${flights.find(f => f.id === fastestFlightId)?.airline}</small>
          </div>
          <div class="stat-icon" style="background:#f5f3ff; color:#8b5cf6;"><i class="fas fa-bolt"></i></div>
        </div>

        <div class="stat-card" style="border-top:4px solid var(--accent-gold);">
          <div>
            <span class="stat-label">Maximum Comfort</span>
            <div class="stat-val" style="font-size:1.2rem; color:var(--accent-gold);">
              ${flights.find(f => f.id === bestComfortFlightId)?.baggageAllowance} kg Baggage
            </div>
            <small style="color:var(--text-muted);">${flights.find(f => f.id === bestComfortFlightId)?.airline}</small>
          </div>
          <div class="stat-icon" style="background:#fffbeb; color:var(--accent-gold);"><i class="fas fa-couch"></i></div>
        </div>
      </div>

      <!-- Full Comparison Table -->
      <div class="table-card" style="overflow-x:auto;">
        <table class="data-table" style="min-width:700px;">
          <thead>
            <tr>
              <th style="width:200px; background:#f1f5f9;">Attribute</th>
              ${flights.map(f => `
                <th style="text-align:center; background:${f.id === bestOverallFlightId ? '#f0f9ff' : '#fff'}; border-left:1px solid var(--border-color);">
                  <div style="font-size:1.1rem; color:var(--primary-navy); font-weight:800;">${f.airline}</div>
                  <div style="font-size:0.85rem; color:var(--text-muted);">${f.flightNumber}</div>
                  ${f.id === bestOverallFlightId ? '<span class="badge badge-info" style="margin-top:4px;"><i class="fas fa-crown"></i> Best Overall</span>' : ''}
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Suitability Score</td>
              ${flights.map(f => `
                <td style="text-align:center; font-size:1.15rem; font-weight:800; color:var(--sky-blue);">
                  ${f.suitabilityScore || 88}/100
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Departure & Arrival</td>
              ${flights.map(f => `
                <td style="text-align:center;">
                  <strong>${Utils.formatTime(f.departureTime)}</strong> (${f.sourceAirport.code})<br>
                  ↓<br>
                  <strong>${Utils.formatTime(f.arrivalTime)}</strong> (${f.destinationAirport.code})
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Duration & Stops</td>
              ${flights.map(f => `
                <td style="text-align:center;">
                  <strong>${f.duration}</strong><br>
                  <span class="badge ${f.stops === 0 ? 'badge-success' : 'badge-warning'}">${f.stops === 0 ? 'Direct' : `${f.stops} Stop`}</span>
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Economy Fare</td>
              ${flights.map(f => `
                <td style="text-align:center; font-size:1.2rem; font-weight:800; color:${f.id === bestPriceFlightId ? 'var(--status-success)' : 'var(--text-main)'};">
                  ${Utils.formatCurrency(f.economyPrice)}
                  ${f.id === bestPriceFlightId ? '<span class="badge badge-success" style="display:block; margin:4px auto; width:fit-content;">Lowest Fare</span>' : ''}
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Business Fare</td>
              ${flights.map(f => `
                <td style="text-align:center; font-weight:700; color:var(--primary-navy);">
                  ${Utils.formatCurrency(f.businessPrice)}
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Baggage Allowance</td>
              ${flights.map(f => `
                <td style="text-align:center;">
                  <strong>${f.baggageAllowance} kg</strong> complimentary
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Aircraft & Seats</td>
              ${flights.map(f => `
                <td style="text-align:center;">
                  ${f.aircraft ? f.aircraft.aircraftType : 'Boeing 777'}<br>
                  <small style="color:var(--text-muted);">${f.availableEconomySeats || 18} seats remaining</small>
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="font-weight:700; background:#f8fafc;">Passenger Rating</td>
              ${flights.map(f => `
                <td style="text-align:center;">
                  <i class="fas fa-star" style="color:#f59e0b;"></i> <strong>${f.rating || 4.5}</strong> / 5.0
                </td>
              `).join('')}
            </tr>
            <tr>
              <td style="background:#f8fafc;"></td>
              ${flights.map(f => `
                <td style="text-align:center; padding:1.25rem;">
                  <a href="booking.html?flightId=${f.id}&class=ECONOMY" class="btn btn-primary btn-sm btn-block">
                    Select This Flight <i class="fas fa-arrow-right"></i>
                  </a>
                </td>
              `).join('')}
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }
};

window.Comparison = Comparison;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('compare.html')) {
    Comparison.init();
  }
});
