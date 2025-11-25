import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useAnimation } from 'framer-motion';
import axios from 'axios';
import Navbar from '../components/Navbar';
import MapComponent from '../components/MapComponent';

// -----------------------------
// HeroMascot - lightweight SVG + Framer Motion
// (no external assets)
// -----------------------------
function HeroMascot({ selectedCity, startDate, endDate, isActive }) {
  const controls = useAnimation();
  const pinned = Boolean(selectedCity);

  useEffect(() => {
    if (isActive) {
      // quick airplane fly-by
      controls.start({
        x: [-180, 180],
        transition: { duration: 1.1, ease: 'easeInOut' },
      }).then(() => controls.set({ x: -180 }));
    }
  }, [isActive, controls]);

  return (
    <div className="w-full h-full flex items-center justify-center pointer-events-none">
      <svg viewBox="0 0 360 240" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="g1" x1="0" x2="1">
            <stop offset="0%" stopColor="#08324b" stopOpacity="1" />
            <stop offset="100%" stopColor="#0b2540" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* background card */}
        <rect x="0" y="0" width="360" height="240" rx="12" fill="url(#g1)" />

        {/* rotating globe group */}
        <g transform="translate(180,120)">
          <motion.g
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 30, ease: 'linear' }}
          >
            <ellipse cx="0" cy="10" rx="110" ry="80" fill="rgba(0,0,0,0.08)" />
            <circle cx="0" cy="0" r="90" fill="#0ea5a3" stroke="#065f60" strokeWidth="2" />
            <path d="M-20,-30 q30,10 50,-5 q10,20 -30,35 q-20,-10 -20,-30z" fill="#0a4f3f" />
            <path d="M10,20 q30,5 45,20 q-40,5 -60,0 q-5,-15 15,-20z" fill="#0a4f3f" />
            <g stroke="rgba(255,255,255,0.06)" strokeWidth="1">
              <ellipse cx="0" cy="0" rx="90" ry="30" fill="none" />
              <ellipse cx="0" cy="0" rx="90" ry="60" fill="none" transform="rotate(30)" />
              <ellipse cx="0" cy="0" rx="90" ry="75" fill="none" transform="rotate(-20)" />
            </g>

            {/* pulsing pin when a city is selected */}
            {pinned && (
              <g transform="translate(28,-24)">
                <motion.circle
                  r={14}
                  fill="rgba(255,255,255,0.08)"
                  animate={{ scale: [1, 1.6, 1] }}
                  transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                />
                <circle r={6} fill="#ff6b6b" stroke="#fff" strokeWidth="1.5" />
                <path d="M0,8 L-4,18 L4,18 Z" fill="#ff6b6b" />
              </g>
            )}
          </motion.g>
        </g>

        {/* paper airplane */}
        <motion.g animate={controls} initial={{ x: -180 }}>
          <g transform="translate(0,40) scale(0.9)">
            <path d="M10 70 L40 50 L20 80 L60 30 L30 90 Z" fill="#ffffff" opacity="0.95" />
            <path d="M10 70 L40 50 L20 80 Z" fill="#67e8f9" opacity="0.9" />
          </g>
        </motion.g>

        {/* caption */}
        <g transform="translate(18,200)">
          <text x="0" y="0" fill="#99f6e4" fontSize="14" fontWeight="600">Voyago</text>
          <text x="0" y="18" fill="#cfeff0" fontSize="12">Dream • Plan • Explore</text>
        </g>
      </svg>
    </div>
  );
}

// -----------------------------
// Dashboard (copy-paste ready)
// -----------------------------
const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [trips, setTrips] = useState([]);
  const [cities, setCities] = useState([]);
  const [cityData, setCityData] = useState([]);

  const [selectedCity, setSelectedCity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState(50000);
  const [showMapModal, setShowMapModal] = useState(false);
  const [planeActive, setPlaneActive] = useState(false); // triggers airplane fly

  const navigate = useNavigate();

  useEffect(() => {
    const u = document.cookie.split('; ').find(row => row.startsWith('session_user='));
    if (u) {
      const userId = u.split('=')[1];
      setUser({ id: userId });
      fetchTrips(userId);
    } else {
      const userId = 1;
      setUser({ id: userId });
      fetchTrips(userId);
    }

    // Fetch cities for dropdown
    axios.get('http://localhost:8000/api/filters').then(res => {
      setCities(res.data.cities || []);
      setCityData(res.data.city_data || []);
    }).catch(err => {
      console.error('Failed to fetch filters', err);
    });
  }, []);

  const fetchTrips = async (userId) => {
    try {
      const res = await axios.get(`http://localhost:8000/api/trips/user/${userId}`);
      setTrips(res.data || []);
    } catch (err) {
      console.error("Failed to fetch trips", err);
    }
  };

  const handleDelete = async (tripId) => {
    if (!window.confirm("Are you sure you want to delete this itinerary?")) return;
    try {
      await axios.delete(`http://localhost:8000/api/trips/${tripId}`);
      fetchTrips(user.id);
    } catch (err) {
      alert("Failed to delete trip");
    }
  };

  const handleStartPlanning = () => {
    if (selectedCity && startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (start < today) {
        return alert("Start date cannot be in the past");
      }
      if (end < start) {
        return alert("End date must be after start date");
      }

      const diffTime = end - start;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive

      if (diffDays <= 0) {
        return alert("Invalid date range");
      }

      // trigger playful airplane animation then navigate
      setPlaneActive(true);
      // navigate after a short visual cue (doesn't block UI significantly)
      setTimeout(() => {
        setPlaneActive(false);
        navigate(`/trip-planner?city=${encodeURIComponent(selectedCity)}&start=${startDate}&end=${endDate}&budget=${budget}&days=${diffDays}`);
      }, 900);
    }
  };

  return (
    <div className="min-h-screen bg-sand">
      <Navbar />

      {/* Hero Section */}
      <div className="bg-navy text-white py-20 px-8 relative overflow-hidden">
        <div className="absolute right-0 top-0 h-full w-1/2 opacity-95 pointer-events-none flex items-center justify-center pr-8">
          <div style={{ width: '420px', height: '320px' }}>
            <HeroMascot
              selectedCity={selectedCity}
              startDate={startDate}
              endDate={endDate}
              isActive={planeActive}
            />
          </div>
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-5xl font-bold mb-6"
          >
            Where to next?
          </motion.h1>
          <p className="text-xl text-teal mb-8 max-w-2xl">
            Select a city, pick your dates, and set your budget to start planning.
          </p>

          <div className="bg-white p-6 rounded-2xl shadow-lg max-w-4xl grid grid-cols-1 md:grid-cols-4 gap-4 text-navy">
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-gray-500 mb-1">Destination</label>
              <select
                className="w-full p-2 rounded-lg bg-gray-50 border border-gray-200 focus:ring-2 focus:ring-teal"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
              >
                <option value="">Select City...</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <button
                onClick={() => setShowMapModal(true)}
                className="w-full mt-2 p-2 rounded-lg bg-blue-50 border-2 border-blue-300 text-blue-700 font-bold hover:bg-blue-100 transition-all flex items-center justify-center gap-2"
              >
                📍 Select on Map
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Start Date</label>
              <input
                type="date"
                className="w-full p-2 rounded-lg bg-gray-50 border border-gray-200"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">End Date</label>
              <input
                type="date"
                className="w-full p-2 rounded-lg bg-gray-50 border border-gray-200"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate || new Date().toISOString().split('T')[0]}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">Budget</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  className="flex-1 p-2 rounded-lg bg-gray-50 border border-gray-200"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="50000"
                />
                <select
                  className="p-2 rounded-lg bg-gray-50 border border-gray-200 text-sm font-bold"
                  defaultValue="INR"
                >
                  <option value="INR">₹ INR</option>
                  <option value="USD">$ USD</option>
                  <option value="EUR">€ EUR</option>
                  <option value="GBP">£ GBP</option>
                  <option value="JPY">¥ JPY</option>
                </select>
              </div>
            </div>
            <div className="md:col-span-4 mt-2">
              <button
                onClick={handleStartPlanning}
                disabled={!selectedCity || !startDate || !endDate}
                className={`w-full px-8 py-3 rounded-xl font-bold transition-all transform ${selectedCity && startDate && endDate && budget
                  ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:scale-105 hover:shadow-xl animate-pulse'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {selectedCity && startDate && endDate && budget ? '🚀 Explore & Plan' : 'Fill All Fields to Continue'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Map Modal */}
      <motion.div>
        {/* AnimatePresence kept out for brevity; reuse as desired */}
      </motion.div>
      {showMapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl h-[80vh] relative shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-2xl font-bold text-navy">Select a Destination</h2>
              <button
                onClick={() => setShowMapModal(false)}
                className="bg-gray-100 hover:bg-gray-200 p-2 rounded-full transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 relative">
              <MapComponent
                places={cityData.map(c => ({
                  Name: c.City,
                  Latitude: c.lat,
                  Longitude: c.lon,
                  Type: 'City'
                }))}
                interactive={true}
                style="mapbox://styles/mapbox/satellite-streets-v12"
                onPlaceSelect={(p) => {
                  setSelectedCity(p.Name);
                  setShowMapModal(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto p-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 -mt-16 relative z-20">
          <div className="bg-white p-6 rounded-2xl shadow-xl">
            <p className="text-gray-500 text-sm">Total Trips</p>
            <p className="text-3xl font-bold text-navy">{trips.length}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-xl">
            <p className="text-gray-500 text-sm">Total Budget Spent</p>
            <p className="text-3xl font-bold text-teal">₹{trips.reduce((acc, t) => acc + (t.total_cost || 0), 0).toLocaleString()}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-xl">
            <p className="text-gray-500 text-sm">Next Adventure</p>
            <p className="text-xl font-bold text-coral">{trips.length > 0 ? trips[trips.length - 1].destination : "Not Planned"}</p>
          </div>
        </div>

        {/* Itineraries List */}
        <h2 className="text-3xl font-bold text-navy mb-8">Your Itineraries</h2>

        {trips.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-sm">
            <p className="text-gray-500 text-lg">You haven't planned any trips yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {trips.map((trip) => (
              <motion.div
                key={trip.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow flex flex-col"
              >
                <div className="p-6 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-2xl font-bold text-navy">{trip.destination}</h3>
                    <span className="bg-sand text-navy px-3 py-1 rounded-full text-xs font-bold">
                      {trip.num_days} Days
                    </span>
                  </div>
                  <div className="space-y-2 text-sm text-gray-600 mb-6">
                    <p>✈️ {trip.travel_mode}</p>
                    <p>💰 ₹{trip.total_cost?.toLocaleString()}</p>
                    <p>📅 Created: {new Date(trip.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="bg-gray-50 p-4 flex gap-4 border-t border-gray-100">
                  <Link
                    to={`/trip-details/${trip.id}`}
                    className="flex-1 bg-navy text-white text-center py-2 rounded-xl font-medium hover:bg-opacity-90"
                  >
                    View Details
                  </Link>
                  <button
                    onClick={() => handleDelete(trip.id)}
                    className="px-4 py-2 text-red-500 hover:bg-red-50 rounded-xl font-medium transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
