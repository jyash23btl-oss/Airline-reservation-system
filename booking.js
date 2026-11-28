/**
 * SKYBOOK FULL END-TO-END BOOKING FLOW ENGINE
 * Controls 9-stage booking journey state, seat allocation, coupons, and payment
 */

const Booking = {
  currentStep: 1,
  flightId: null,
  flightData: null,
  travelClass: 'ECONOMY',
  passengerCount: 1,
  passengers: [],
  preferences: {
    windowPreference: false,
    aislePreference: false,
    extraLegroom: false,
    quietZone: false,
    nearExit: false,
    accessibilityPreference: false
  },
  selectedSeats: [], // Array of { passengerIndex, seatId, seatNumber, seatType }
  baggageWeightKg: 20,
  appliedCoupon: null,
  discountAmount: 0,
  paymentMethod: 'UPI',

  async init() {
    this.flightId = Utils.getParam('flightId') || 1;
    this.travelClass = (Utils.getParam('class') || 'ECONOMY').toUpperCase();
    this.passengerCount = parseInt(Utils.getParam('passengers') || 1);

    // Initialize default passenger slots
    this.passengers = [];
    const loggedUser = Api.getUser();
    for (let i = 0; i < this.passengerCount; i++) {
      this.passengers.push({
        name: (i === 0 && loggedUser) ? loggedUser.name : '',
        age: (i === 0) ? 28 : '',
        gender: 'MALE',
        phone: (i === 0 && loggedUser) ? '+1-555-0199' : '',
        email: (i === 0 && loggedUser) ? loggedUser.email : '',
        passportNumber: '',
        emergencyContact: ''
      });
    }

    Utils.showLoader('booking-content-area', 'Preparing your flight reservation...');

    try {
      this.flightData = await Api.get(`/flights/${this.flightId}`);
      this.renderStep(1);
    } catch (err) {
      Utils.showToast('Could not load flight details: ' + err.message, 'error');
    }
  },

  setStep(step) {
    // Validation before moving next
    if (step > this.currentStep) {
      if (this.currentStep === 2 && !this.validatePassengers()) return;
      if (this.currentStep === 4 && !this.validateSeatSelections()) return;
    }

    this.currentStep = step;
    this.updateStepperUI();
    this.renderStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  updateStepperUI() {
    for (let s = 1; s <= 9; s++) {
      const el = document.getElementById(`step-indicator-${s}`);
      if (el) {
        el.className = `step-item ${s === this.currentStep ? 'active' : (s < this.currentStep ? 'completed' : '')}`;
      }
    }
  },

  renderStep(step) {
    const container = document.getElementById('booking-content-area');
    if (!container || !this.flightData) return;

    switch (step) {
      case 1:
        this.renderStep1ClassSelection(container);
        break;
      case 2:
        this.renderStep2PassengerDetails(container);
        break;
      case 3:
        this.renderStep3Preferences(container);
        break;
      case 4:
        this.renderStep4SeatSelection(container);
        break;
      case 5:
        this.renderStep5BaggageAssistant(container);
        break;
      case 6:
        this.renderStep6SmartCoupons(container);
        break;
      case 7:
        this.renderStep7BookingSummary(container);
        break;
      case 8:
        this.renderStep8SimulatedPayment(container);
        break;
      case 9:
        this.renderStep9Confirmation(container);
        break;
    }
  },

  // STEP 1: CLASS SELECTION
  renderStep1ClassSelection(container) {
    const f = this.flightData;
    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm);">
        <h2 style="margin-bottom:0.5rem;"><i class="fas fa-plane-departure" style="color:var(--sky-blue);"></i> Select Travel Class</h2>
        <p style="margin-bottom:2rem;">Choose the cabin class that best suits your travel preferences and baggage requirements.</p>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:2rem;">
          <!-- Economy Card -->
          <div style="border:2px solid ${this.travelClass === 'ECONOMY' ? 'var(--sky-blue)' : 'var(--border-color)'}; border-radius:var(--radius-lg); padding:2rem; background:${this.travelClass === 'ECONOMY' ? '#f0f9ff' : '#fff'}; cursor:pointer; transition:var(--transition);" onclick="Booking.selectClass('ECONOMY')">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <h3>Economy Class</h3>
              <span class="price-val">${Utils.formatCurrency(f.economyPrice)}</span>
            </div>
            <p style="margin-bottom:1.5rem;">Affordable, comfortable, and efficient travel option with standard amenities.</p>
            <ul style="list-style:none; margin-bottom:2rem; font-size:0.9rem; display:flex; flex-direction:column; gap:0.5rem;">
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> ${f.baggageAllowance} kg Complimentary Baggage</li>
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> Standard In-Flight Seating</li>
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> Digital Boarding Pass & QR Check-in</li>
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> Complimentary Snacks & Refreshments</li>
            </ul>
            <button class="btn ${this.travelClass === 'ECONOMY' ? 'btn-primary' : 'btn-outline'} btn-block" style="${this.travelClass !== 'ECONOMY' ? 'color:var(--primary-navy); border-color:var(--border-color);' : ''}">
              ${this.travelClass === 'ECONOMY' ? 'Selected' : 'Select Economy'}
            </button>
          </div>

          <!-- Business Card -->
          <div style="border:2px solid ${this.travelClass === 'BUSINESS' ? 'var(--sky-blue)' : 'var(--border-color)'}; border-radius:var(--radius-lg); padding:2rem; background:${this.travelClass === 'BUSINESS' ? '#f0f9ff' : '#fff'}; cursor:pointer; transition:var(--transition);" onclick="Booking.selectClass('BUSINESS')">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <div>
                <h3>Business Class</h3>
                <span class="badge badge-info" style="margin-top:2px;">VIP Experience</span>
              </div>
              <span class="price-val" style="color:var(--sky-blue);">${Utils.formatCurrency(f.businessPrice)}</span>
            </div>
            <p style="margin-bottom:1.5rem;">Superior legroom, priority airport handling, and gourmet dining.</p>
            <ul style="list-style:none; margin-bottom:2rem; font-size:0.9rem; display:flex; flex-direction:column; gap:0.5rem;">
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> Up to 40 kg Premium Baggage Allowance</li>
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> Priority Check-in & Fast-track Security</li>
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> Airport VIP Lounge Access</li>
              <li><i class="fas fa-check" style="color:var(--status-success);"></i> Dedicated Cabin Crew & Multi-course Meals</li>
            </ul>
            <button class="btn ${this.travelClass === 'BUSINESS' ? 'btn-primary' : 'btn-outline'} btn-block" style="${this.travelClass !== 'BUSINESS' ? 'color:var(--primary-navy); border-color:var(--border-color);' : ''}">
              ${this.travelClass === 'BUSINESS' ? 'Selected' : 'Select Business'}
            </button>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; margin-top:2.5rem;">
          <button class="btn btn-primary btn-lg" onclick="Booking.setStep(2)">
            Continue to Passenger Details <i class="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    `;
  },

  selectClass(cls) {
    this.travelClass = cls;
    this.renderStep1ClassSelection(document.getElementById('booking-content-area'));
  },

  // STEP 2: PASSENGER DETAILS
  renderStep2PassengerDetails(container) {
    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
          <div>
            <h2><i class="fas fa-users" style="color:var(--sky-blue);"></i> Passenger Information</h2>
            <p>Enter the details for all traveling passengers. Names must match government-issued IDs.</p>
          </div>
          <button class="btn btn-outline btn-sm" style="color:var(--sky-blue); border-color:var(--sky-blue);" onclick="Booking.addPassenger()">
            <i class="fas fa-plus"></i> Add Passenger
          </button>
        </div>

        <form id="passengers-form" onsubmit="event.preventDefault(); Booking.savePassengersAndNext();">
          ${this.passengers.map((p, idx) => `
            <div style="background:#f8fafc; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.5rem; margin-bottom:1.5rem;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                <h4 style="color:var(--primary-navy);">Passenger ${idx + 1} ${idx === 0 ? '(Primary Traveler)' : ''}</h4>
                ${idx > 0 ? `<button type="button" class="btn btn-danger btn-sm" onclick="Booking.removePassenger(${idx})"><i class="fas fa-trash"></i> Remove</button>` : ''}
              </div>

              <div style="display:grid; grid-template-columns:2fr 1fr 1fr; gap:1rem; margin-bottom:1rem;">
                <div class="form-group">
                  <label class="form-label">Full Name *</label>
                  <input type="text" class="form-control" required value="${p.name || ''}" placeholder="e.g. Alex Morgan" onchange="Booking.updatePassengerField(${idx}, 'name', this.value)">
                </div>
                <div class="form-group">
                  <label class="form-label">Age *</label>
                  <input type="number" min="1" max="120" class="form-control" required value="${p.age || ''}" placeholder="e.g. 28" onchange="Booking.updatePassengerField(${idx}, 'age', parseInt(this.value))">
                </div>
                <div class="form-group">
                  <label class="form-label">Gender *</label>
                  <select class="form-control" onchange="Booking.updatePassengerField(${idx}, 'gender', this.value)">
                    <option value="MALE" ${p.gender === 'MALE' ? 'selected' : ''}>Male</option>
                    <option value="FEMALE" ${p.gender === 'FEMALE' ? 'selected' : ''}>Female</option>
                    <option value="OTHER" ${p.gender === 'OTHER' ? 'selected' : ''}>Other</option>
                  </select>
                </div>
              </div>

              <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:1rem;">
                <div class="form-group">
                  <label class="form-label">Phone Number</label>
                  <input type="tel" class="form-control" value="${p.phone || ''}" placeholder="+1-555-0199" onchange="Booking.updatePassengerField(${idx}, 'phone', this.value)">
                </div>
                <div class="form-group">
                  <label class="form-label">Email Address</label>
                  <input type="email" class="form-control" value="${p.email || ''}" placeholder="alex@example.com" onchange="Booking.updatePassengerField(${idx}, 'email', this.value)">
                </div>
                <div class="form-group">
                  <label class="form-label">Passport / ID No</label>
                  <input type="text" class="form-control" value="${p.passportNumber || ''}" placeholder="US98765432" onchange="Booking.updatePassengerField(${idx}, 'passportNumber', this.value)">
                </div>
              </div>
            </div>
          `).join('')}

          <div style="display:flex; justify-content:space-between; margin-top:2rem;">
            <button type="button" class="btn btn-outline" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="Booking.setStep(1)">
              <i class="fas fa-arrow-left"></i> Back
            </button>
            <button type="submit" class="btn btn-primary btn-lg">
              Continue to Seating Preferences <i class="fas fa-arrow-right"></i>
            </button>
          </div>
        </form>
      </div>
    `;
  },

  updatePassengerField(index, field, value) {
    if (this.passengers[index]) {
      this.passengers[index][field] = value;
    }
  },

  addPassenger() {
    if (this.passengers.length >= 6) {
      Utils.showToast('Maximum 6 passengers per group booking.', 'warning');
      return;
    }
    this.passengers.push({ name: '', age: '', gender: 'MALE', phone: '', email: '', passportNumber: '', emergencyContact: '' });
    this.passengerCount = this.passengers.length;
    this.renderStep2PassengerDetails(document.getElementById('booking-content-area'));
  },

  removePassenger(idx) {
    this.passengers.splice(idx, 1);
    this.passengerCount = this.passengers.length;
    this.renderStep2PassengerDetails(document.getElementById('booking-content-area'));
  },

  validatePassengers() {
    for (let i = 0; i < this.passengers.length; i++) {
      const p = this.passengers[i];
      if (!p.name || !p.name.trim()) {
        Utils.showToast(`Please enter full name for Passenger ${i + 1}`, 'warning');
        return false;
      }
      if (!p.age || p.age < 1) {
        Utils.showToast(`Please enter a valid age for Passenger ${i + 1}`, 'warning');
        return false;
      }
    }
    return true;
  },

  savePassengersAndNext() {
    if (this.validatePassengers()) {
      this.setStep(3);
    }
  },

  // STEP 3: TRAVEL PREFERENCES
  renderStep3Preferences(container) {
    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm);">
        <h2 style="margin-bottom:0.5rem;"><i class="fas fa-sliders-h" style="color:var(--sky-blue);"></i> Seating & Comfort Preferences</h2>
        <p style="margin-bottom:2rem;">Our Smart Recommendation Engine will score and recommend the optimal seats on the airplane map based on your selections.</p>

        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:1.5rem; margin-bottom:2.5rem;">
          <label style="background:#f8fafc; border:2px solid ${this.preferences.windowPreference ? 'var(--sky-blue)' : 'var(--border-color)'}; padding:1.25rem; border-radius:var(--radius-md); cursor:pointer; display:flex; align-items:flex-start; gap:0.75rem;">
            <input type="checkbox" style="margin-top:4px; accent-color:var(--sky-blue);" ${this.preferences.windowPreference ? 'checked' : ''} onchange="Booking.preferences.windowPreference = this.checked; Booking.renderStep3Preferences(document.getElementById('booking-content-area'));">
            <div>
              <strong>Window Seat</strong>
              <small style="display:block; color:var(--text-muted);">Scenic exterior views & side wall headrest support.</small>
            </div>
          </label>

          <label style="background:#f8fafc; border:2px solid ${this.preferences.aislePreference ? 'var(--sky-blue)' : 'var(--border-color)'}; padding:1.25rem; border-radius:var(--radius-md); cursor:pointer; display:flex; align-items:flex-start; gap:0.75rem;">
            <input type="checkbox" style="margin-top:4px; accent-color:var(--sky-blue);" ${this.preferences.aislePreference ? 'checked' : ''} onchange="Booking.preferences.aislePreference = this.checked; Booking.renderStep3Preferences(document.getElementById('booking-content-area'));">
            <div>
              <strong>Aisle Seat</strong>
              <small style="display:block; color:var(--text-muted);">Direct unhindered access to aisle and lavatories.</small>
            </div>
          </label>

          <label style="background:#f8fafc; border:2px solid ${this.preferences.extraLegroom ? 'var(--sky-blue)' : 'var(--border-color)'}; padding:1.25rem; border-radius:var(--radius-md); cursor:pointer; display:flex; align-items:flex-start; gap:0.75rem;">
            <input type="checkbox" style="margin-top:4px; accent-color:var(--sky-blue);" ${this.preferences.extraLegroom ? 'checked' : ''} onchange="Booking.preferences.extraLegroom = this.checked; Booking.renderStep3Preferences(document.getElementById('booking-content-area'));">
            <div>
              <strong>Extra Legroom</strong>
              <small style="display:block; color:var(--text-muted);">More stretch space in front bulkheads or exit rows.</small>
            </div>
          </label>

          <label style="background:#f8fafc; border:2px solid ${this.preferences.quietZone ? 'var(--sky-blue)' : 'var(--border-color)'}; padding:1.25rem; border-radius:var(--radius-md); cursor:pointer; display:flex; align-items:flex-start; gap:0.75rem;">
            <input type="checkbox" style="margin-top:4px; accent-color:var(--sky-blue);" ${this.preferences.quietZone ? 'checked' : ''} onchange="Booking.preferences.quietZone = this.checked; Booking.renderStep3Preferences(document.getElementById('booking-content-area'));">
            <div>
              <strong>Quiet Zone</strong>
              <small style="display:block; color:var(--text-muted);">Low-noise forward cabin zone ideal for rest or work.</small>
            </div>
          </label>

          <label style="background:#f8fafc; border:2px solid ${this.preferences.nearExit ? 'var(--sky-blue)' : 'var(--border-color)'}; padding:1.25rem; border-radius:var(--radius-md); cursor:pointer; display:flex; align-items:flex-start; gap:0.75rem;">
            <input type="checkbox" style="margin-top:4px; accent-color:var(--sky-blue);" ${this.preferences.nearExit ? 'checked' : ''} onchange="Booking.preferences.nearExit = this.checked; Booking.renderStep3Preferences(document.getElementById('booking-content-area'));">
            <div>
              <strong>Near Exit</strong>
              <small style="display:block; color:var(--text-muted);">Proximity to aircraft doors for rapid deplaning.</small>
            </div>
          </label>

          <label style="background:#f8fafc; border:2px solid ${this.preferences.accessibilityPreference ? 'var(--sky-blue)' : 'var(--border-color)'}; padding:1.25rem; border-radius:var(--radius-md); cursor:pointer; display:flex; align-items:flex-start; gap:0.75rem;">
            <input type="checkbox" style="margin-top:4px; accent-color:var(--sky-blue);" ${this.preferences.accessibilityPreference ? 'checked' : ''} onchange="Booking.preferences.accessibilityPreference = this.checked; Booking.renderStep3Preferences(document.getElementById('booking-content-area'));">
            <div>
              <strong>Accessibility Friendly</strong>
              <small style="display:block; color:var(--text-muted);">Front cabin row seats with reduced walking distance.</small>
            </div>
          </label>
        </div>

        <div style="display:flex; justify-content:space-between;">
          <button type="button" class="btn btn-outline" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="Booking.setStep(2)">
            <i class="fas fa-arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary btn-lg" onclick="Booking.setStep(4)">
            Proceed to Smart Seat Map <i class="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    `;
  },

  // STEP 4: SEAT SELECTION WITH INTERACTIVE SEAT MAP
  async renderStep4SeatSelection(container) {
    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm);">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.5rem;">
          <div>
            <h2><i class="fas fa-chair" style="color:var(--sky-blue);"></i> Airplane Seat Selection</h2>
            <p>Select seats for <strong>${this.passengers.length} passenger(s)</strong>. Recommended seats are highlighted based on your preferences.</p>
          </div>
          ${this.passengers.length > 1 ? `
            <button class="btn btn-secondary btn-sm" onclick="Booking.autoArrangeFamilySeats()">
              <i class="fas fa-magic"></i> Auto-Arrange Group Together
            </button>
          ` : ''}
        </div>

        <!-- Recommendation Banner -->
        <div id="seat-recommendation-banner" style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:var(--radius-md); padding:1rem 1.25rem; margin-bottom:2rem; display:flex; align-items:center; justify-content:space-between;">
          <div style="display:flex; align-items:center; gap:0.75rem;">
            <i class="fas fa-lightbulb" style="color:var(--sky-blue); font-size:1.5rem;"></i>
            <div>
              <strong style="color:var(--primary-navy);" id="rec-banner-title">Smart Seat Assistant Active</strong>
              <small style="display:block; color:var(--text-muted);" id="rec-banner-desc">Evaluating cabin matrix against your preferences...</small>
            </div>
          </div>
        </div>

        <!-- Passenger Seat Assignment Selector -->
        <div style="display:flex; gap:1rem; margin-bottom:2rem; flex-wrap:wrap;">
          ${this.passengers.map((p, idx) => {
            const assigned = this.selectedSeats.find(s => s.passengerIndex === idx);
            return `
              <div style="background:#f8fafc; border:1.5px solid ${assigned ? 'var(--status-success)' : 'var(--border-color)'}; border-radius:var(--radius-md); padding:0.75rem 1.25rem; flex:1; min-width:180px;">
                <small style="color:var(--text-muted); display:block;">Passenger ${idx + 1}</small>
                <strong>${p.name || 'Traveler ' + (idx + 1)}</strong>
                <div style="margin-top:4px; font-size:0.85rem;">
                  Seat: ${assigned ? `<span class="badge badge-success">${assigned.seatNumber} (${assigned.seatType})</span>` : '<span class="badge badge-warning">Unselected</span>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Seat Map Container -->
        <div id="interactive-seatmap-canvas" style="min-height:300px;">
          <!-- Dynamically populated by Seats.render() -->
        </div>

        <div style="display:flex; justify-content:space-between; margin-top:2.5rem;">
          <button type="button" class="btn btn-outline" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="Booking.setStep(3)">
            <i class="fas fa-arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary btn-lg" onclick="Booking.saveSeatsAndNext()">
            Continue to Baggage Assistant <i class="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    `;

    if (window.Seats) {
      window.Seats.loadAndRender(this.flightId, this.travelClass, this.preferences);
    }
  },

  async autoArrangeFamilySeats() {
    try {
      const res = await Api.post('/seats/family-arrangement', {
        flightId: this.flightId,
        passengerCount: this.passengers.length,
        travelClass: this.travelClass
      });

      if (res && res.allocatedSeats) {
        this.selectedSeats = res.allocatedSeats.map((seat, idx) => ({
          passengerIndex: idx,
          seatId: seat.id,
          seatNumber: seat.seatNumber,
          seatType: seat.seatType
        }));
        Utils.showToast(`Arranged: ${res.description}`, 'success');
        this.renderStep4SeatSelection(document.getElementById('booking-content-area'));
      }
    } catch (err) {
      Utils.showToast('Could not auto-arrange contiguous group: ' + err.message, 'warning');
    }
  },

  validateSeatSelections() {
    if (this.selectedSeats.length < this.passengers.length) {
      Utils.showToast(`Please select seats for all ${this.passengers.length} passenger(s).`, 'warning');
      return false;
    }
    return true;
  },

  saveSeatsAndNext() {
    if (this.validateSeatSelections()) {
      this.setStep(5);
    }
  },

  // STEP 5: BAGGAGE ASSISTANT
  renderStep5BaggageAssistant(container) {
    const f = this.flightData;
    const allowed = f.baggageAllowance * this.passengers.length;

    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm);">
        <h2 style="margin-bottom:0.5rem;"><i class="fas fa-suitcase-rolling" style="color:var(--sky-blue);"></i> Baggage Compatibility Assistant</h2>
        <p style="margin-bottom:2rem;">Check your expected baggage weight against the complimentary allowance for this flight.</p>

        <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:2rem;">
          <div>
            <div class="form-group" style="margin-bottom:1.5rem;">
              <label class="form-label">Total Expected Baggage Weight (kg) across ${this.passengers.length} passenger(s)</label>
              <input type="number" id="baggage-declared-input" class="form-control" style="font-size:1.2rem; font-weight:700;" value="${this.baggageWeightKg}" min="0" max="200" oninput="Booking.updateBaggageCheck(this.value)">
            </div>

            <div id="baggage-status-box" style="padding:1.5rem; border-radius:var(--radius-md); background:#f0fdf4; border:1px solid #bbf7d0;">
              <div style="display:flex; align-items:center; gap:0.75rem;">
                <i class="fas fa-check-circle" style="color:var(--status-success); font-size:1.5rem;"></i>
                <div>
                  <strong style="color:var(--primary-navy);">Compliant Baggage</strong>
                  <p style="margin:0; font-size:0.875rem;">Your baggage is within the standard complimentary limit of ${allowed} kg (${f.baggageAllowance} kg/passenger).</p>
                </div>
              </div>
            </div>
          </div>

          <div style="background:#f8fafc; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.5rem;">
            <h4 style="margin-bottom:1rem;">Allowance Summary</h4>
            <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem; font-size:0.9rem;">
              <span style="color:var(--text-muted);">Passengers:</span>
              <strong>${this.passengers.length}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem; font-size:0.9rem;">
              <span style="color:var(--text-muted);">Allowance / Passenger:</span>
              <strong>${f.baggageAllowance} kg</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem; font-size:0.9rem;">
              <span style="color:var(--text-muted);">Cabin Hand Baggage:</span>
              <strong>7 kg (Complimentary)</strong>
            </div>
            <div style="border-top:1px solid var(--border-color); padding-top:0.75rem; display:flex; justify-content:space-between;">
              <strong>Total Complimentary:</strong>
              <strong style="color:var(--sky-blue); font-size:1.1rem;">${allowed} kg</strong>
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-top:2.5rem;">
          <button type="button" class="btn btn-outline" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="Booking.setStep(4)">
            <i class="fas fa-arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary btn-lg" onclick="Booking.setStep(6)">
            Continue to Smart Offers <i class="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    `;
  },

  updateBaggageCheck(val) {
    this.baggageWeightKg = parseInt(val) || 0;
    const allowed = this.flightData.baggageAllowance * this.passengers.length;
    const box = document.getElementById('baggage-status-box');
    if (!box) return;

    if (this.baggageWeightKg <= allowed) {
      box.style.background = '#f0fdf4';
      box.style.borderColor = '#bbf7d0';
      box.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <i class="fas fa-check-circle" style="color:var(--status-success); font-size:1.5rem;"></i>
          <div>
            <strong style="color:var(--primary-navy);">Compliant Baggage</strong>
            <p style="margin:0; font-size:0.875rem;">Your baggage is within the standard complimentary limit of ${allowed} kg.</p>
          </div>
        </div>
      `;
    } else {
      const excess = this.baggageWeightKg - allowed;
      const fee = excess * 450;
      box.style.background = '#fffbeb';
      box.style.borderColor = '#fde68a';
      box.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <i class="fas fa-exclamation-triangle" style="color:var(--status-warning); font-size:1.5rem;"></i>
          <div>
            <strong style="color:var(--primary-navy);">${excess} kg Above Standard Allowance</strong>
            <p style="margin:0; font-size:0.875rem;">Estimated excess baggage fee at check-in counter: ${Utils.formatCurrency(fee)} (₹450/kg).</p>
          </div>
        </div>
      `;
    }
  },

  // STEP 6: SMART COUPONS
  async renderStep6SmartCoupons(container) {
    const unitFare = this.travelClass === 'BUSINESS' ? this.flightData.businessPrice : this.flightData.economyPrice;
    const baseTotal = unitFare * this.passengers.length;

    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm);">
        <h2 style="margin-bottom:0.5rem;"><i class="fas fa-tags" style="color:var(--sky-blue);"></i> Smart Promo Offers & Coupons</h2>
        <p style="margin-bottom:2rem;">Our coupon engine automatically recommends the best eligible discounts for your booking value.</p>

        <!-- Manual Coupon Input -->
        <div style="display:flex; gap:0.75rem; max-width:480px; margin-bottom:2rem;">
          <input type="text" id="coupon-code-input" class="form-control" placeholder="Enter Promo Code (e.g. FLYHIGH2026)" value="${this.appliedCoupon ? this.appliedCoupon.code : ''}" style="text-transform:uppercase;">
          <button class="btn btn-primary" onclick="Booking.applyManualCoupon()">Apply</button>
        </div>

        <div id="eligible-coupons-list" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:1.25rem;">
          <!-- Loaded dynamically -->
        </div>

        <div style="display:flex; justify-content:space-between; margin-top:2.5rem;">
          <button type="button" class="btn btn-outline" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="Booking.setStep(5)">
            <i class="fas fa-arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary btn-lg" onclick="Booking.setStep(7)">
            Review Booking Summary <i class="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
    `;

    try {
      const coupons = await Api.get(`/coupons/eligible?amount=${baseTotal}`);
      const listEl = document.getElementById('eligible-coupons-list');
      if (listEl && coupons) {
        listEl.innerHTML = coupons.map(c => `
          <div style="border:2px dashed ${this.appliedCoupon && this.appliedCoupon.code === c.code ? 'var(--status-success)' : 'var(--border-color)'}; background:${this.appliedCoupon && this.appliedCoupon.code === c.code ? '#f0fdf4' : '#fff'}; border-radius:var(--radius-md); padding:1.25rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
              <strong style="color:var(--sky-blue); font-size:1.1rem; letter-spacing:1px;">${c.code}</strong>
              <span class="badge badge-info">${c.discountType === 'PERCENTAGE' ? c.discountValue + '% OFF' : '₹' + c.discountValue + ' FLAT'}</span>
            </div>
            <p style="font-size:0.825rem; color:var(--text-muted); margin-bottom:0.75rem;">
              Save up to ${Utils.formatCurrency(c.maximumDiscount)} on orders above ${Utils.formatCurrency(c.minimumAmount)}.
            </p>
            <button class="btn ${this.appliedCoupon && this.appliedCoupon.code === c.code ? 'btn-success' : 'btn-outline'} btn-sm btn-block" style="${!this.appliedCoupon || this.appliedCoupon.code !== c.code ? 'color:var(--primary-navy); border-color:var(--border-color);' : ''}" onclick="Booking.selectCoupon('${c.code}', ${c.calculatedDiscount})">
              ${this.appliedCoupon && this.appliedCoupon.code === c.code ? 'Applied' : 'Apply Coupon'}
            </button>
          </div>
        `).join('');
      }
    } catch (err) {}
  },

  async applyManualCoupon() {
    const input = document.getElementById('coupon-code-input');
    if (!input || !input.value.trim()) return;

    const unitFare = this.travelClass === 'BUSINESS' ? this.flightData.businessPrice : this.flightData.economyPrice;
    const baseTotal = unitFare * this.passengers.length;

    try {
      const res = await Api.post('/coupons/apply', {
        code: input.value.trim().toUpperCase(),
        bookingAmount: baseTotal
      });
      this.appliedCoupon = res;
      this.discountAmount = res.calculatedDiscount || 500;
      Utils.showToast(`Promo code '${res.code}' applied! Saved ${Utils.formatCurrency(this.discountAmount)}`, 'success');
      this.renderStep6SmartCoupons(document.getElementById('booking-content-area'));
    } catch (err) {
      Utils.showToast(err.message || 'Invalid promo code.', 'error');
    }
  },

  selectCoupon(code, discount) {
    this.appliedCoupon = { code: code };
    this.discountAmount = discount || 480;
    Utils.showToast(`Promo code '${code}' applied! Saved ${Utils.formatCurrency(this.discountAmount)}`, 'success');
    this.renderStep6SmartCoupons(document.getElementById('booking-content-area'));
  },

  // STEP 7: SUMMARY & GROUP FARE SPLIT
  renderStep7BookingSummary(container) {
    const f = this.flightData;
    const unitFare = this.travelClass === 'BUSINESS' ? f.businessPrice : f.economyPrice;
    const baseFare = unitFare * this.passengers.length;
    const tax = Math.round(baseFare * 0.12);
    const finalTotal = Math.max(0, baseFare + tax - this.discountAmount);
    const individualShare = Math.round(finalTotal / this.passengers.length);

    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm);">
        <h2 style="margin-bottom:0.5rem;"><i class="fas fa-receipt" style="color:var(--sky-blue);"></i> Review Booking Summary</h2>
        <p style="margin-bottom:2rem;">Please review your itinerary, passenger allocations, and fare distribution before proceeding to payment.</p>

        <div style="display:grid; grid-template-columns:1.6fr 1fr; gap:2rem;">
          <!-- Left: Itinerary & Passengers -->
          <div>
            <div style="background:#f8fafc; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.5rem; margin-bottom:1.5rem;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                <div>
                  <h3 style="color:var(--primary-navy);">${f.airline} • ${f.flightNumber}</h3>
                  <small style="color:var(--text-muted);">${f.aircraft ? f.aircraft.aircraftType : 'Boeing 737'} • ${this.travelClass} Class</small>
                </div>
                <span class="badge badge-info">${f.duration} (${f.stops === 0 ? 'Non-stop' : '1 Stop'})</span>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <div style="font-size:1.25rem; font-weight:800;">${Utils.formatTime(f.departureTime)}</div>
                  <div style="font-size:0.85rem; color:var(--text-muted);">${f.sourceAirport.code} (${f.sourceAirport.city})</div>
                </div>
                <div style="color:var(--sky-blue); font-size:1.2rem;">✈</div>
                <div style="text-align:right;">
                  <div style="font-size:1.25rem; font-weight:800;">${Utils.formatTime(f.arrivalTime)}</div>
                  <div style="font-size:0.85rem; color:var(--text-muted);">${f.destinationAirport.code} (${f.destinationAirport.city})</div>
                </div>
              </div>
            </div>

            <!-- Group Fare Splitting Table -->
            <div class="table-card">
              <div class="table-header-bar">
                <h4><i class="fas fa-calculator" style="color:var(--sky-blue);"></i> Group Fare Distribution</h4>
                <small style="color:var(--text-muted);">${this.passengers.length} Traveler(s)</small>
              </div>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Passenger</th>
                    <th>Seat</th>
                    <th>Individual Share</th>
                  </tr>
                </thead>
                <tbody>
                  ${this.passengers.map((p, idx) => {
                    const seat = this.selectedSeats.find(s => s.passengerIndex === idx);
                    return `
                      <tr>
                        <td><strong>${p.name}</strong> (${p.gender})</td>
                        <td><span class="badge badge-info">${seat ? seat.seatNumber : 'Unassigned'}</span></td>
                        <td><strong style="color:var(--primary-navy);">${Utils.formatCurrency(individualShare)}</strong></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Right: Price Breakdown Card -->
          <div style="background:#f8fafc; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.5rem; height:fit-content;">
            <h4 style="margin-bottom:1.25rem;">Fare Breakdown</h4>
            <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem; font-size:0.9rem;">
              <span style="color:var(--text-muted);">Base Fare (${this.passengers.length} × ${Utils.formatCurrency(unitFare)}):</span>
              <strong>${Utils.formatCurrency(baseFare)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem; font-size:0.9rem;">
              <span style="color:var(--text-muted);">Aviation Taxes & Fees (12%):</span>
              <strong>${Utils.formatCurrency(tax)}</strong>
            </div>
            ${this.discountAmount > 0 ? `
              <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem; font-size:0.9rem; color:var(--status-success);">
                <span>Promo Discount (${this.appliedCoupon ? this.appliedCoupon.code : 'PROMO'}):</span>
                <strong>-${Utils.formatCurrency(this.discountAmount)}</strong>
              </div>
            ` : ''}
            <div style="border-top:2px solid var(--border-color); margin-top:1rem; padding-top:1rem; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:1.1rem; font-weight:800;">Final Amount:</span>
              <span class="price-val" style="color:var(--sky-blue);">${Utils.formatCurrency(finalTotal)}</span>
            </div>

            <button class="btn btn-primary btn-lg btn-block" style="margin-top:1.5rem;" onclick="Booking.setStep(8)">
              Proceed to Payment <i class="fas fa-lock"></i>
            </button>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-start; margin-top:2.5rem;">
          <button type="button" class="btn btn-outline" style="color:var(--primary-navy); border-color:var(--border-color);" onclick="Booking.setStep(6)">
            <i class="fas fa-arrow-left"></i> Back to Offers
          </button>
        </div>
      </div>
    `;
  },

  // STEP 8: SIMULATED PAYMENT
  renderStep8SimulatedPayment(container) {
    const f = this.flightData;
    const unitFare = this.travelClass === 'BUSINESS' ? f.businessPrice : f.economyPrice;
    const baseFare = unitFare * this.passengers.length;
    const tax = Math.round(baseFare * 0.12);
    const finalTotal = Math.max(0, baseFare + tax - this.discountAmount);

    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:2rem; box-shadow:var(--shadow-sm); max-width:680px; margin:0 auto;">
        <div style="text-align:center; margin-bottom:2rem;">
          <h2><i class="fas fa-shield-alt" style="color:var(--status-success);"></i> Secure Simulated Payment</h2>
          <p>Academic prototype simulation. No real financial transactions or card CVV storage.</p>
          <div style="font-size:2rem; font-weight:800; color:var(--primary-navy); margin-top:0.75rem;">
            ${Utils.formatCurrency(finalTotal)}
          </div>
        </div>

        <!-- Payment Method Tabs -->
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:0.75rem; margin-bottom:2rem;">
          <button class="btn ${this.paymentMethod === 'UPI' ? 'btn-primary' : 'btn-outline'}" style="${this.paymentMethod !== 'UPI' ? 'color:var(--primary-navy); border-color:var(--border-color);' : ''}" onclick="Booking.selectPaymentMethod('UPI')">
            <i class="fas fa-mobile-alt"></i> UPI
          </button>
          <button class="btn ${this.paymentMethod === 'CREDIT_CARD' ? 'btn-primary' : 'btn-outline'}" style="${this.paymentMethod !== 'CREDIT_CARD' ? 'color:var(--primary-navy); border-color:var(--border-color);' : ''}" onclick="Booking.selectPaymentMethod('CREDIT_CARD')">
            <i class="fas fa-credit-card"></i> Credit Card
          </button>
          <button class="btn ${this.paymentMethod === 'DEBIT_CARD' ? 'btn-primary' : 'btn-outline'}" style="${this.paymentMethod !== 'DEBIT_CARD' ? 'color:var(--primary-navy); border-color:var(--border-color);' : ''}" onclick="Booking.selectPaymentMethod('DEBIT_CARD')">
            <i class="fas fa-money-check"></i> Debit Card
          </button>
          <button class="btn ${this.paymentMethod === 'NET_BANKING' ? 'btn-primary' : 'btn-outline'}" style="${this.paymentMethod !== 'NET_BANKING' ? 'color:var(--primary-navy); border-color:var(--border-color);' : ''}" onclick="Booking.selectPaymentMethod('NET_BANKING')">
            <i class="fas fa-university"></i> Net Banking
          </button>
        </div>

        <!-- Method Specific Inputs -->
        <div id="payment-input-section" style="background:#f8fafc; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.5rem; margin-bottom:2rem;">
          ${this.getPaymentInputsHtml()}
        </div>

        <button id="pay-now-btn" class="btn btn-success btn-lg btn-block" onclick="Booking.executeSimulatedPayment()">
          Pay ${Utils.formatCurrency(finalTotal)} & Confirm Booking <i class="fas fa-check"></i>
        </button>
      </div>
    `;
  },

  selectPaymentMethod(method) {
    this.paymentMethod = method;
    this.renderStep8SimulatedPayment(document.getElementById('booking-content-area'));
  },

  getPaymentInputsHtml() {
    if (this.paymentMethod === 'UPI') {
      return `
        <div class="form-group">
          <label class="form-label">Virtual Payment Address (UPI ID)</label>
          <input type="text" class="form-control" value="alexmorgan@okaxis" placeholder="username@upi">
          <small style="color:var(--text-muted);">Supports Google Pay, PhonePe, Paytm, and BHIM.</small>
        </div>
      `;
    } else if (this.paymentMethod === 'NET_BANKING') {
      return `
        <div class="form-group">
          <label class="form-label">Select Bank</label>
          <select class="form-control">
            <option>HDFC Bank</option>
            <option>State Bank of India (SBI)</option>
            <option>ICICI Bank</option>
            <option>Axis Bank</option>
          </select>
        </div>
      `;
    } else {
      return `
        <div class="form-group" style="margin-bottom:1rem;">
          <label class="form-label">Cardholder Name</label>
          <input type="text" class="form-control" value="Alex Morgan" placeholder="Name as printed on card">
        </div>
        <div class="form-group">
          <label class="form-label">Card Number (Simulated)</label>
          <input type="text" class="form-control" value="•••• •••• •••• 4242" placeholder="4532 •••• •••• 4242">
          <small style="color:var(--text-muted); font-size:0.75rem;">CVV and full card numbers are never stored in compliance with security guidelines.</small>
        </div>
      `;
    }
  },

  async executeSimulatedPayment() {
    const btn = document.getElementById('pay-now-btn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing Secure Payment...';
    }

    try {
      // Build Booking Payload
      const payload = {
        flightId: this.flightId,
        classType: this.travelClass,
        passengers: this.passengers.map((p, idx) => {
          const s = this.selectedSeats.find(seat => seat.passengerIndex === idx);
          return {
            ...p,
            selectedSeatId: s ? s.seatId : 1
          };
        }),
        couponCode: this.appliedCoupon ? this.appliedCoupon.code : null,
        totalBaggageWeightKg: this.baggageWeightKg,
        paymentMethod: this.paymentMethod
      };

      const res = await Api.post('/bookings', payload);
      this.confirmedBooking = res;
      Utils.showToast('Payment Successful! Booking confirmed.', 'success');
      this.setStep(9);
    } catch (err) {
      Utils.showToast('Payment/Booking failed: ' + err.message, 'error');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = 'Retry Payment';
      }
    }
  },

  // STEP 9: CONFIRMATION & DIGITAL BOARDING PASS
  renderStep9Confirmation(container) {
    const b = this.confirmedBooking || {
      id: 1,
      bookingReference: "SKY-2026-000101",
      flight: this.flightData,
      classType: this.travelClass,
      totalAmount: 4896.00
    };

    container.innerHTML = `
      <div style="background:#fff; border-radius:var(--radius-lg); border:1px solid var(--border-color); padding:3rem 2rem; box-shadow:var(--shadow-sm); text-align:center; max-width:760px; margin:0 auto;">
        <div style="width:72px; height:72px; border-radius:50%; background:#ecfdf5; color:var(--status-success); display:flex; align-items:center; justify-content:center; font-size:2.5rem; margin:0 auto 1.5rem auto;">
          <i class="fas fa-check"></i>
        </div>

        <h1 style="color:var(--primary-navy); margin-bottom:0.5rem;">Booking Confirmed!</h1>
        <p style="color:var(--text-muted); font-size:1.1rem; margin-bottom:1.5rem;">
          Your reservation reference is <strong style="color:var(--sky-blue);">${b.bookingReference}</strong>
        </p>

        <div style="background:#f8fafc; border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.5rem; margin-bottom:2rem; text-align:left;">
          <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem;">
            <span style="color:var(--text-muted);">Flight Number:</span>
            <strong>${b.flight.flightNumber} (${b.flight.airline})</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem;">
            <span style="color:var(--text-muted);">Route:</span>
            <strong>${b.flight.sourceAirport.city} (${b.flight.sourceAirport.code}) → ${b.flight.destinationAirport.city} (${b.flight.destinationAirport.code})</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem;">
            <span style="color:var(--text-muted);">Travel Date:</span>
            <strong>${Utils.formatDateTime(b.flight.departureTime)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.75rem;">
            <span style="color:var(--text-muted);">Class & Passengers:</span>
            <strong>${b.classType} • ${this.passengers.length} Passenger(s)</strong>
          </div>
          <div style="border-top:1px solid var(--border-color); padding-top:0.75rem; display:flex; justify-content:space-between;">
            <span style="font-weight:700;">Total Amount Paid:</span>
            <strong style="color:var(--status-success); font-size:1.2rem;">${Utils.formatCurrency(b.totalAmount)}</strong>
          </div>
        </div>

        <div style="display:flex; justify-content:center; gap:1rem; flex-wrap:wrap;">
          <a href="boarding-pass.html?bookingId=${b.id}" class="btn btn-primary btn-lg">
            <i class="fas fa-qrcode"></i> View Digital Boarding Pass
          </a>
          <a href="booking-history.html" class="btn btn-outline btn-lg" style="color:var(--primary-navy); border-color:var(--border-color);">
            <i class="fas fa-ticket-alt"></i> My Trips
          </a>
          <a href="index.html" class="btn btn-outline btn-lg" style="color:var(--text-muted); border-color:var(--border-color);">
            Back to Home
          </a>
        </div>
      </div>
    `;
  }
};

window.Booking = Booking;

document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('booking.html')) {
    Booking.init();
  }
});
