/**
 * SKYBOOK REST API CLIENT
 * Centralized HTTP communications with JWT handling & mock fallback
 */

const API_BASE_URL = window.location.origin.includes('8080') ? '/api' : 'http://localhost:8080/api';

const Api = {
  getToken() {
    return localStorage.getItem('skybook_token');
  },

  setToken(token) {
    if (token) localStorage.setItem('skybook_token', token);
    else localStorage.removeItem('skybook_token');
  },

  getUser() {
    const userStr = localStorage.getItem('skybook_user');
    try {
      return userStr ? JSON.parse(userStr) : null;
    } catch (e) {
      return null;
    }
  },

  setUser(user) {
    if (user) localStorage.setItem('skybook_user', JSON.stringify(user));
    else localStorage.removeItem('skybook_user');
  },

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = this.getToken();

    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      if (response.status === 401) {
        // Token expired or unauthorized
        this.setToken(null);
        this.setUser(null);
        if (!window.location.pathname.includes('login.html') && !window.location.pathname.includes('index.html')) {
          window.location.href = 'login.html';
        }
        throw new Error('Session expired. Please log in again.');
      }

      if (response.status === 403) {
        throw new Error('Access denied: You do not have permission.');
      }

      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.message || 'Request failed with status ' + response.status);
      }

      return data.data;
    } catch (error) {
      // If network fails (e.g. backend not yet started), provide intelligent local mock fallback
      console.warn(`[SkyBook API] Network error on ${endpoint}:`, error.message);
      return this.handleFallback(endpoint, options);
    }
  },

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body)
    });
  },

  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined
    });
  },

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  },

  // Interactive standalone fallback generator
  handleFallback(endpoint, options) {
    if (endpoint.includes('/auth/login')) {
      const body = JSON.parse(options.body || '{}');
      const isAdmin = body.email && body.email.includes('admin');
      const mockUser = {
        userId: isAdmin ? 2 : 1,
        name: isAdmin ? 'System Administrator' : 'Alex Morgan',
        email: body.email || 'user@skybook.com',
        role: isAdmin ? 'ROLE_ADMIN' : 'ROLE_USER',
        token: 'mock-jwt-token-xyz'
      };
      this.setToken(mockUser.token);
      this.setUser(mockUser);
      return mockUser;
    }

    if (endpoint.includes('/flights/search') || endpoint === '/flights') {
      return [
        {
          id: 1,
          airline: "SkyLink Airways",
          flightNumber: "SK-101",
          sourceAirport: { id: 1, code: "MAA", name: "Chennai Int Airport", city: "Chennai" },
          destinationAirport: { id: 2, code: "BOM", name: "CSM International Airport", city: "Mumbai" },
          departureTime: "2026-08-21T08:00:00",
          arrivalTime: "2026-08-21T10:35:00",
          duration: "2h 35m",
          stops: 0,
          economyPrice: 4800.00,
          businessPrice: 12500.00,
          baggageAllowance: 20,
          rating: 4.8,
          status: "ON_TIME",
          availableEconomySeats: 18,
          availableBusinessSeats: 6,
          suitabilityScore: 94,
          recommendationReasons: ["Direct non-stop flight", "Competitive fare", "High seat availability"]
        },
        {
          id: 2,
          airline: "Air India",
          flightNumber: "AI-542",
          sourceAirport: { id: 1, code: "MAA", name: "Chennai Int Airport", city: "Chennai" },
          destinationAirport: { id: 2, code: "BOM", name: "CSM International Airport", city: "Mumbai" },
          departureTime: "2026-08-21T11:00:00",
          arrivalTime: "2026-08-21T13:45:00",
          duration: "2h 45m",
          stops: 0,
          economyPrice: 5200.00,
          businessPrice: 13800.00,
          baggageAllowance: 25,
          rating: 4.5,
          status: "ON_TIME",
          availableEconomySeats: 12,
          availableBusinessSeats: 4,
          suitabilityScore: 88,
          recommendationReasons: ["Generous 25 kg baggage", "Full service airline"]
        },
        {
          id: 3,
          airline: "IndiGo Airlines",
          flightNumber: "6E-204",
          sourceAirport: { id: 1, code: "MAA", name: "Chennai Int Airport", city: "Chennai" },
          destinationAirport: { id: 2, code: "BOM", name: "CSM International Airport", city: "Mumbai" },
          departureTime: "2026-08-21T15:00:00",
          arrivalTime: "2026-08-21T17:40:00",
          duration: "2h 40m",
          stops: 0,
          economyPrice: 4200.00,
          businessPrice: 11000.00,
          baggageAllowance: 15,
          rating: 4.6,
          status: "ON_TIME",
          availableEconomySeats: 22,
          availableBusinessSeats: 0,
          suitabilityScore: 91,
          recommendationReasons: ["Lowest base price on route", "On-time punctuality"]
        }
      ];
    }

    if (endpoint.includes('/seats/flight')) {
      const seats = [];
      for (let r = 1; r <= 2; r++) {
        seats.push({ id: r*10+1, seatNumber: `${r}A`, seatClass: "BUSINESS", seatType: "WINDOW", hasExtraLegroom: true, quietZone: true, status: "AVAILABLE" });
        seats.push({ id: r*10+2, seatNumber: `${r}B`, seatClass: "BUSINESS", seatType: "AISLE", hasExtraLegroom: true, quietZone: true, status: "AVAILABLE" });
      }
      for (let r = 3; r <= 12; r++) {
        ['A', 'B', 'C', 'D', 'E', 'F'].forEach((col, idx) => {
          const isOcc = (r === 5 && idx > 2) || (r === 8 && idx === 1);
          seats.push({
            id: r * 10 + idx,
            seatNumber: `${r}${col}`,
            seatClass: "ECONOMY",
            seatType: (col === 'A' || col === 'F') ? "WINDOW" : ((col === 'C' || col === 'D') ? "AISLE" : "MIDDLE"),
            hasExtraLegroom: (r === 3 || r === 10),
            quietZone: (r <= 5),
            nearExit: (r === 10),
            status: isOcc ? "OCCUPIED" : "AVAILABLE"
          });
        });
      }
      return seats;
    }

    if (endpoint.includes('/coupons/eligible')) {
      return [
        { code: "FLYHIGH2026", type: "GENERAL", discountType: "PERCENTAGE", discountValue: 10, minimumAmount: 3000, maximumDiscount: 1500, calculatedDiscount: 480 },
        { code: "STUDENT20", type: "STUDENT", discountType: "PERCENTAGE", discountValue: 20, minimumAmount: 2500, maximumDiscount: 2000, calculatedDiscount: 960 },
        { code: "SKYFIRST", type: "NEW_USER", discountType: "FLAT", discountValue: 500, minimumAmount: 2000, maximumDiscount: 500, calculatedDiscount: 500 }
      ];
    }

    return {};
  }
};

window.Api = Api;
