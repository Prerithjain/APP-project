import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ThreeScene from '../components/ThreeScene';
import { motion } from 'framer-motion';
import axios from 'axios';
import Navbar from '../components/Navbar';

const Dashboard = () => {
    const [user, setUser] = useState(null);
    const [trips, setTrips] = useState([]);
    const [cities, setCities] = useState([]);

    const [selectedCity, setSelectedCity] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [budget, setBudget] = useState(50000);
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
        axios.get('http://localhost:8000/api/filters').then(res => setCities(res.data.cities));
    }, []);

    const fetchTrips = async (userId) => {
        try {
            const res = await axios.get(`http://localhost:8000/api/trips/user/${userId}`);
            setTrips(res.data);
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
            // Calculate days
            const start = new Date(startDate);
            const end = new Date(endDate);
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // Inclusive

            if (diffDays <= 0) return alert("End date must be after start date");

            navigate(`/trip-planner?city=${encodeURIComponent(selectedCity)}&start=${startDate}&end=${endDate}&budget=${budget}&days=${diffDays}`);
        }
    };

    return (
        <div className="min-h-screen bg-sand">
            <Navbar />

            {/* Hero Section */}
            <div className="bg-navy text-white py-20 px-8 relative overflow-hidden">
                <div className="absolute right-0 top-0 h-full w-1/2 opacity-20 pointer-events-none">
                    <ThreeScene modelUrl="/models/globe.glb" animationName="rotate" scale={3} position={[2, 0, 0]} />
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
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Start Date</label>
                            <input
                                type="date"
                                className="w-full p-2 rounded-lg bg-gray-50 border border-gray-200"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">End Date</label>
                            <input
                                type="date"
                                className="w-full p-2 rounded-lg bg-gray-50 border border-gray-200"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Budget (₹)</label>
                            <input
                                type="number"
                                className="w-full p-2 rounded-lg bg-gray-50 border border-gray-200"
                                value={budget}
                                onChange={(e) => setBudget(e.target.value)}
                            />
                        </div>
                        <div className="md:col-span-4 mt-2">
                            <button
                                onClick={handleStartPlanning}
                                disabled={!selectedCity || !startDate || !endDate}
                                className="w-full bg-teal text-white px-8 py-3 rounded-xl font-bold hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                Explore & Plan
                            </button>
                        </div>
                    </div>
                </div>
            </div>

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
