/**
 * SKYBOOK FLIGHT SEARCH & FILTERING CONTROLLER
 */

const Flights = {
  allFlights: [],
  selectedForCompare: new Set(),
  currentTravelClass: 'ECONOMY',

  async init() {
    const from = Utils.getParam('from');
    const to = Utils.getParam('to');
    const depDate = Utils.getParam('departureDate');
    const passengers = Utils.getParam('passengers') || 1;
    this.currentTravelClass = (Utils.getParam('travelClass') || 'ECONOMY').toUpperCase();

    // Update Header Search Summary
    const summaryEl = document.getElementById('search-route-summary');
    if (summaryEl) {
      summaryEl.textContent = `${from || 'All Origins'} → ${to || 'All Destinations'}`;
    }

    Utils.showLoader('flight-results-container', 'Searching available flights across airlines...');

    try {
      const params = new URLSearchParams(window.location.search);
      const flights = await Api.get(`/flights/search?${params.toString()}`);
      this.allFlights = flights || [];
      this.populateAirlineFilters();
      this.renderFlights(this.allFlights);
    } catch (err) {
      document.getElementById('flight-results-container').innerHTML = `
        <div style="text-align:center; padding:3rem; background:#fff; border-radius:var(--radius-lg);">
          <i class="fas fa-plane-slash" style="font-size:3rem; color:var(--text-muted); margin-bottom:1rem;"></i>
          <h3>No Flights Found</h3>
          <p>We couldn't find flights matching your specific criteria. Try modifying your dates or routes.</p>
          <a href="index.html" class="btn btn-primary btn-sm" style="margin-top:1rem;">Search Again</a>
        </div>
      `;
    }
  },

  renderFlights(flights) {
    const container = document.getElementById('flight-results-container');
    const countEl = document.getElementById('results-count');
    if (countEl) countEl.textContent = `${flights.length} flights available`;

    if (flights.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding:3rem; background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color);">
          <i class="fas fa-filter" style="font-size:2.5rem; color:var(--text-muted); margin-bottom:1rem;"></i>
          <h3>No matching flights</h3>
          <p>Try clearing filters to view all available options on this route.</p>
          <button class="btn btn-outline btn-sm" style="margin-top:1rem; color:var(--sky-blue); border-color:var(--sky-blue);" onclick="Flights.resetFilters()">Reset Filters</button>
        </div>
      `;
      return;
    }

    // Find highest suitability score for highlighting
    const maxScore = Math.max(...flights.map(f => f.suitabilityScore || 85));

    container.innerHTML = flights.map(f => {
      const price = this.currentTravelClass === 'BUSINESS' ? f.businessPrice : f.economyPrice;
      const isRecommended = (f.suitabilityScore || 85) === maxScore && maxScore >= 88;
      const isComparing = this.selectedForCompare.has(f.id);

      return `
        <div class="flight-card ${isRecommended ? 'suitability-recommended' : ''}">
          ${isRecommended ? `
            <div class="suitability-badge">
              <i class="fas fa-crown"></i>
              <span>Best Overall (${f.suitabilityScore || 94}/100 Suitability)</span>
            </div>
          ` : ''}

          <!-- Airline Info -->
          <div class="airline-info">
            <div class="airline-logo-box">
              <i class="fas fa-plane"></i>
            </div>
            <div>
              <div class="airline-name">${f.airline}</div>
              <div class="flight-number">${f.flightNumber} • ${f.aircraft ? f.aircraft.aircraftType : 'Boeing 737'}</div>
              <div style="margin-top:4px;">
                <span class="badge badge-info" style="font-size:0.7rem;"><i class="fas fa-star" style="color:#f59e0b;"></i> ${f.rating || 4.5}</span>
                <span style="font-size:0.75rem; color:var(--text-muted); margin-left:4px;">${f.baggageAllowance} kg baggage</span>
              </div>
            </div>
          </div>

          <!-- Timeline -->
          <div class="flight-timeline">
            <div class="time-point">
              <div class="time-val">${Utils.formatTime(f.departureTime)}</div>
              <div class="airport-code">${f.sourceAirport.code} • ${f.sourceAirport.city}</div>
            </div>

            <div class="duration-line-wrap">
              <div class="duration-text">${f.duration}</div>
              <div class="duration-line"></div>
              <div class="stops-tag">${f.stops === 0 ? 'Direct Non-stop' : `${f.stops} Stop`}</div>
            </div>

            <div class="time-point">
              <div class="time-val">${Utils.formatTime(f.arrivalTime)}</div>
              <div class="airport-code">${f.destinationAirport.code} • ${f.destinationAirport.city}</div>
            </div>
          </div>

          <!-- Price & Action -->
          <div class="flight-pricing-action">
            <div class="price-val">${Utils.formatCurrency(price)}</div>
            <small style="color:var(--text-muted); font-size:0.75rem;">per passenger (${this.currentTravelClass})</small>
            <div class="seats-remaining-tag">${f.availableEconomySeats || 18} seats remaining</div>

            <div style="display:flex; gap:0.5rem; width:100%; margin-top:0.5rem;">
              <button class="btn btn-outline btn-sm" style="flex:1; color:var(--primary-navy); border-color:var(--border-color);" onclick="Flights.toggleCompare(${f.id})">
                ${isComparing ? '<i class="fas fa-check" style="color:var(--status-success);"></i> Added' : '<i class="fas fa-columns"></i> Compare'}
              </button>
              <a href="booking.html?flightId=${f.id}&class=${this.currentTravelClass}&passengers=${Utils.getParam('passengers') || 1}" class="btn btn-primary btn-sm" style="flex:1;">
                Select <i class="fas fa-arrow-right"></i>
              </a>
            </div>
          </div>
        </div>
      `;
    }).join('');

    this.updateCompareBar();
  },

  populateAirlineFilters() {
    const container = document.getElementById('airline-filter-list');
    if (!container) return;

    const airlines = [...new Set(this.allFlights.map(f => f.airline))];
    container.innerHTML = airlines.map(a => `
      <label class="filter-checkbox-item">
        <span><input type="checkbox" value="${a}" onchange="Flights.applyFilters()"> ${a}</span>
        <small style="color:var(--text-muted);">${this.allFlights.filter(f => f.airline === a).length}</small>
      </label>
    `).join('');
  },

  applyFilters() {
    const selectedAirlines = Array.from(document.querySelectorAll('#airline-filter-list input:checked')).map(cb => cb.value);
    const selectedStops = Array.from(document.querySelectorAll('#stops-filter-list input:checked')).map(cb => parseInt(cb.value));
    const maxPrice = document.getElementById('price-range-slider') ? parseFloat(document.getElementById('price-range-slider').value) : null;

    let filtered = this.allFlights.filter(f => {
      const price = this.currentTravelClass === 'BUSINESS' ? f.businessPrice : f.economyPrice;
      if (maxPrice && price > maxPrice) return false;
      if (selectedAirlines.length > 0 && !selectedAirlines.includes(f.airline)) return false;
      if (selectedStops.length > 0 && !selectedStops.includes(f.stops)) return false;
      return true;
    });

    const sortBy = document.getElementById('sort-by-select') ? document.getElementById('sort-by-select').value : 'price_asc';
    filtered.sort((a, b) => {
      const pA = this.currentTravelClass === 'BUSINESS' ? a.businessPrice : a.economyPrice;
      const pB = this.currentTravelClass === 'BUSINESS' ? b.businessPrice : b.economyPrice;
      if (sortBy === 'price_asc') return pA - pB;
      if (sortBy === 'price_desc') return pB - pA;
      if (sortBy === 'rating_desc') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'score_desc') return (b.suitabilityScore || 0) - (a.suitabilityScore || 0);
      return 0;
    });

    this.renderFlights(filtered);
  },

  resetFilters() {
    document.querySelectorAll('.filter-sidebar input[type="checkbox"]').forEach(cb => cb.checked = false);
    if (document.getElementById('price-range-slider')) {
      document.getElementById('price-range-slider').value = 50000;
      document.getElementById('price-range-val').textContent = '₹50,000';
    }
    this.renderFlights(this.allFlights);
  },

  toggleCompare(flightId) {
    if (this.selectedForCompare.has(flightId)) {
      this.selectedForCompare.delete(flightId);
    } else {
      if (this.selectedForCompare.size >= 4) {
        Utils.showToast('You can compare a maximum of 4 flights at once.', 'warning');
        return;
      }
      this.selectedForCompare.add(flightId);
    }
    this.renderFlights(this.allFlights);
  },

  updateCompareBar() {
    let bar = document.getElementById('floating-compare-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'floating-compare-bar';
      bar.style.cssText = `
        position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
        background: var(--primary-navy); color: #fff; padding: 0.85rem 1.75rem;
        border-radius: var(--radius-full); box-shadow: var(--shadow-xl);
        display: none; align-items: center; gap: 1.5rem; z-index: 1000;
        border: 1px solid rgba(255,255,255,0.2); animation: fadeIn 0.2s ease;
      `;
      document.body.appendChild(bar);
    }

    if (this.selectedForCompare.size >= 2) {
      bar.style.display = 'flex';
      const ids = Array.from(this.selectedForCompare).join(',');
      bar.innerHTML = `
        <span><strong style="color:var(--accent-cyan);">${this.selectedForCompare.size}</strong> flights selected for comparison</span>
        <div style="display:flex; gap:0.5rem;">
          <a href="compare.html?ids=${ids}" class="btn btn-primary btn-sm"><i class="fas fa-columns"></i> Compare Now</a>
          <button class="btn btn-outline btn-sm" onclick="Flights.clearCompare()">Clear</button>
        </div>
      `;
    } else if (this.selectedForCompare.size === 1) {
      bar.style.display = 'flex';
      bar.innerHTML = `
        <span>Select at least <strong style="color:var(--accent-cyan);">1 more</strong> flight to compare</span>
        <button class="btn btn-outline btn-sm" onclick="Flights.clearCompare()">Clear</button>
      `;
    } else {
      bar.style.display = 'none';
    }
  },

  clearCompare() {
    this.selectedForCompare.clear();
    this.renderFlights(this.allFlights);
  }
};

window.Flights = Flights;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('flights.html')) {
    Flights.init();
  }
});
