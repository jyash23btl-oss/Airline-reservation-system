/**
 * SKYBOOK LANDING PAGE & SEARCH WIDGET LOGIC
 */

const AIRPORTS = [
  { code: 'MAA', city: 'Chennai', name: 'Chennai International Airport', country: 'India' },
  { code: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj Airport', country: 'India' },
  { code: 'DEL', city: 'Delhi', name: 'Indira Gandhi International Airport', country: 'India' },
  { code: 'DXB', city: 'Dubai', name: 'Dubai International Airport', country: 'UAE' },
  { code: 'SIN', city: 'Singapore', name: 'Singapore Changi Airport', country: 'Singapore' },
  { code: 'LHR', city: 'London', name: 'London Heathrow Airport', country: 'UK' },
  { code: 'JFK', city: 'New York', name: 'John F. Kennedy Airport', country: 'USA' },
  { code: 'CDG', city: 'Paris', name: 'Charles de Gaulle Airport', country: 'France' },
  { code: 'HND', city: 'Tokyo', name: 'Tokyo Haneda Airport', country: 'Japan' },
  { code: 'FRA', city: 'Frankfurt', name: 'Frankfurt Airport', country: 'Germany' }
];

const Home = {
  init() {
    this.setupDatePickers();
    this.setupAutocomplete('search-from', 'from-dropdown');
    this.setupAutocomplete('search-to', 'to-dropdown');
    this.renderPopularDestinations();
  },

  setupDatePickers() {
    const depInput = document.getElementById('search-departure');
    const retInput = document.getElementById('search-return');
    if (!depInput) return;

    const today = new Date().toISOString().split('T')[0];
    depInput.min = today;
    if (retInput) retInput.min = today;

    // Set default departure to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    depInput.value = tomorrow.toISOString().split('T')[0];
  },

  setupAutocomplete(inputId, dropdownId) {
    const input = document.getElementById(inputId);
    const dropdown = document.getElementById(dropdownId);
    if (!input || !dropdown) return;

    input.addEventListener('input', () => {
      const val = input.value.trim().toLowerCase();
      if (!val) {
        dropdown.style.display = 'none';
        return;
      }

      const matches = AIRPORTS.filter(a => 
        a.code.toLowerCase().includes(val) ||
        a.city.toLowerCase().includes(val) ||
        a.name.toLowerCase().includes(val)
      );

      if (matches.length === 0) {
        dropdown.style.display = 'none';
        return;
      }

      dropdown.innerHTML = matches.map(a => `
        <div class="autocomplete-item" onclick="Home.selectAirport('${inputId}', '${dropdownId}', '${a.code} - ${a.city}')">
          <div>
            <strong>${a.city}</strong> (${a.country})
            <small style="display:block; color:var(--text-muted); font-size:0.75rem;">${a.name}</small>
          </div>
          <span class="autocomplete-code">${a.code}</span>
        </div>
      `).join('');

      dropdown.style.display = 'block';
    });

    document.addEventListener('click', (e) => {
      if (!input.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = 'none';
      }
    });
  },

  selectAirport(inputId, dropdownId, text) {
    const input = document.getElementById(inputId);
    const dropdown = document.getElementById(dropdownId);
    if (input) input.value = text;
    if (dropdown) dropdown.style.display = 'none';
  },

  swapAirports() {
    const from = document.getElementById('search-from');
    const to = document.getElementById('search-to');
    if (from && to) {
      const temp = from.value;
      from.value = to.value;
      to.value = temp;
    }
  },

  handleSearch(event) {
    event.preventDefault();
    const fromVal = document.getElementById('search-from').value.trim();
    const toVal = document.getElementById('search-to').value.trim();
    const depDate = document.getElementById('search-departure').value;
    const passengers = document.getElementById('search-passengers').value;
    const travelClass = document.getElementById('search-class').value;

    if (!fromVal || !toVal) {
      Utils.showToast('Please select both Origin and Destination airports.', 'warning');
      return;
    }

    const fromCode = fromVal.split(' - ')[0] || fromVal;
    const toCode = toVal.split(' - ')[0] || toVal;

    if (fromCode.toLowerCase() === toCode.toLowerCase()) {
      Utils.showToast('Origin and Destination airports cannot be the same.', 'error');
      return;
    }

    const params = new URLSearchParams({
      from: fromCode,
      to: toCode,
      departureDate: depDate,
      passengers: passengers,
      travelClass: travelClass
    });

    window.location.href = `flights.html?${params.toString()}`;
  },

  renderPopularDestinations() {
    const container = document.getElementById('popular-destinations-grid');
    if (!container) return;

    const destinations = [
      { city: 'Mumbai', code: 'BOM', country: 'India', fare: '₹4,800', icon: 'fa-city' },
      { city: 'Dubai', code: 'DXB', country: 'UAE', fare: '₹18,500', icon: 'fa-gem' },
      { city: 'Singapore', code: 'SIN', country: 'Singapore', fare: '₹22,000', icon: 'fa-water' },
      { city: 'London', code: 'LHR', country: 'UK', fare: '₹45,000', icon: 'fa-landmark' }
    ];

    container.innerHTML = destinations.map(d => `
      <div class="destination-card">
        <div class="destination-img">
          <i class="fas ${d.icon}"></i>
        </div>
        <div class="destination-body">
          <div class="destination-city">${d.city} (${d.code})</div>
          <div class="destination-country">${d.country}</div>
          <div class="destination-price-row">
            <div>
              <small style="color:var(--text-muted); display:block; font-size:0.75rem;">Fares Starting From</small>
              <span class="destination-fare">${d.fare}</span>
            </div>
            <a href="flights.html?to=${d.code}" class="btn btn-primary btn-sm">View Flights</a>
          </div>
        </div>
      </div>
    `).join('');
  }
};

window.Home = Home;

document.addEventListener('DOMContentLoaded', () => {
  Home.init();
});
