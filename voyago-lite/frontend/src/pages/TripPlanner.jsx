import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import Navbar from '../components/Navbar';

const TripPlanner = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const cityParam = searchParams.get('city');
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');
    const budgetParam = searchParams.get('budget');
    const daysParam = searchParams.get('days');

    const [places, setPlaces] = useState([]);
    const [filteredPlaces, setFilteredPlaces] = useState([]);
    const [selectedPlaces, setSelectedPlaces] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [filters, setFilters] = useState({
        types: [],
        significance: [],
        minRating: 0,
        maxFee: 5000,
        dslrAllowed: false,
        bestTime: ''
    });

    const [uniqueOptions, setUniqueOptions] = useState({
        types: [],
        significance: [],
        bestTime: []
    });

    // Trip Config (Initialized from URL)
    const [tripConfig, setTripConfig] = useState({
        days: daysParam || 3,
        budget: budgetParam || 50000,
        travelMode: 'Flight',
        startDate: startParam,
        endDate: endParam
    });

    useEffect(() => {
        if (cityParam) {
            fetchPlaces(cityParam);
        }
    }, [cityParam]);

    const fetchPlaces = async (city) => {
        setLoading(true);
        try {
            const res = await axios.get(`http://localhost:8000/api/places?city=${encodeURIComponent(city)}`);
            setPlaces(res.data);
            setFilteredPlaces(res.data);

            // Extract unique options for filters
            const types = [...new Set(res.data.map(p => p.Type))].filter(Boolean);
            const sigs = [...new Set(res.data.map(p => p.Significance))].filter(Boolean);
            const times = [...new Set(res.data.map(p => p.Best_Time_to_visit))].filter(Boolean);

            setUniqueOptions({ types, significance: sigs, bestTime: times });
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // Apply filters
    useEffect(() => {
        let result = places;

        if (filters.types.length > 0) {
            result = result.filter(p => filters.types.includes(p.Type));
        }
        if (filters.significance.length > 0) {
            result = result.filter(p => filters.significance.includes(p.Significance));
        }
        if (filters.minRating > 0) {
            result = result.filter(p => p.Google_review_rating >= filters.minRating);
        }
        if (filters.dslrAllowed) {
            result = result.filter(p => p.DSLR_Allowed === 'Yes');
        }
        if (filters.maxFee < 5000) {
            result = result.filter(p => p.Entrance_Fee_INR <= filters.maxFee);
        }
        if (filters.bestTime) {
            result = result.filter(p => p.Best_Time_to_visit === filters.bestTime);
        }

        setFilteredPlaces(result);
    }, [filters, places]);

    const togglePlaceSelection = (placeName) => {
        if (selectedPlaces.includes(placeName)) {
            setSelectedPlaces(prev => prev.filter(p => p !== placeName));
        } else {
            setSelectedPlaces(prev => [...prev, placeName]);
        }
    };

    const handleCreateTrip = async () => {
        if (selectedPlaces.length === 0) return alert("Select at least one place!");

        try {
            const userId = 1; // Mock
            const res = await axios.post('http://localhost:8000/api/trips/create', {
                user_id: userId,
                origin: 'Your Location',
                destination: cityParam,
                categories: filters.types, // Just for metadata
                num_days: Number(tripConfig.days),
                budget: Number(tripConfig.budget),
                travel_mode: tripConfig.travelMode,
                selected_places: selectedPlaces,
                start_date: tripConfig.startDate,
                end_date: tripConfig.endDate
            });
            alert("Trip Created Successfully! Check your email.");
            navigate('/dashboard');
        } catch (err) {
            console.error(err);
            alert("Failed to create trip");
        }
    };

    if (!cityParam) return <div className="p-8 text-center">Please select a city from the Dashboard.</div>;

    return (
        <div className="min-h-screen bg-sand">
            <Navbar />

            <div className="flex h-[calc(100vh-64px)] overflow-hidden">
                {/* Sidebar Filters */}
                <div className="w-80 bg-white shadow-xl overflow-y-auto p-6 flex-shrink-0 z-20">
                    <h2 className="text-xl font-bold text-navy mb-6">Filters</h2>

                    {/* Rating */}
                    <div className="mb-6">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Min Rating: {filters.minRating}+</label>
                        <input
                            type="range" min="0" max="5" step="0.5"
                            value={filters.minRating}
                            onChange={e => setFilters({ ...filters, minRating: Number(e.target.value) })}
                            className="w-full accent-teal"
                        />
                    </div>

                    {/* Entrance Fee */}
                    <div className="mb-6">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Max Fee: ₹{filters.maxFee}</label>
                        <input
                            type="range" min="0" max="5000" step="100"
                            value={filters.maxFee}
                            onChange={e => setFilters({ ...filters, maxFee: Number(e.target.value) })}
                            className="w-full accent-teal"
                        />
                    </div>

                    {/* DSLR */}
                    <div className="mb-6 flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={filters.dslrAllowed}
                            onChange={e => setFilters({ ...filters, dslrAllowed: e.target.checked })}
                            className="w-5 h-5 text-teal rounded focus:ring-teal"
                        />
                        <label className="text-sm font-bold text-gray-700">DSLR Allowed Only</label>
                    </div>

                    {/* Types */}
                    <div className="mb-6">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
                        <div className="flex flex-wrap gap-2">
                            {uniqueOptions.types.map(t => (
                                <button
                                    key={t}
                                    onClick={() => {
                                        const newTypes = filters.types.includes(t)
                                            ? filters.types.filter(x => x !== t)
                                            : [...filters.types, t];
                                        setFilters({ ...filters, types: newTypes });
                                    }}
                                    className={`px-3 py-1 rounded-full text-xs transition-colors ${filters.types.includes(t) ? 'bg-navy text-white' : 'bg-gray-100 text-gray-600'
                                        }`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Significance */}
                    <div className="mb-6">
                        <label className="block text-sm font-bold text-gray-700 mb-2">Significance</label>
                        <div className="flex flex-wrap gap-2">
                            {uniqueOptions.significance.map(s => (
                                <button
                                    key={s}
                                    onClick={() => {
                                        const newSigs = filters.significance.includes(s)
                                            ? filters.significance.filter(x => x !== s)
                                            : [...filters.significance, s];
                                        setFilters({ ...filters, significance: newSigs });
                                    }}
                                    className={`px-3 py-1 rounded-full text-xs transition-colors ${filters.significance.includes(s) ? 'bg-coral text-white' : 'bg-gray-100 text-gray-600'
                                        }`}
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 overflow-y-auto p-8 relative">
                    <div className="max-w-5xl mx-auto pb-32">
                        <div className="flex justify-between items-end mb-8">
                            <div>
                                <h1 className="text-4xl font-bold text-navy mb-2">Explore {cityParam}</h1>
                                <p className="text-gray-600">Found {filteredPlaces.length} places matching your criteria</p>
                            </div>

                            {/* Trip Config Display */}
                            <div className="flex gap-4 bg-white p-4 rounded-xl shadow-sm">
                                <div className="text-center px-4 border-r border-gray-100">
                                    <p className="text-xs font-bold text-gray-500">Dates</p>
                                    <p className="font-bold text-navy">{tripConfig.startDate} - {tripConfig.endDate}</p>
                                </div>
                                <div className="text-center px-4">
                                    <p className="text-xs font-bold text-gray-500">Budget</p>
                                    <p className="font-bold text-teal">₹{tripConfig.budget}</p>
                                </div>
                            </div>
                        </div>

                        {loading ? (
                            <div className="text-center py-20">Loading places...</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filteredPlaces.map((place, idx) => {
                                    const isSelected = selectedPlaces.includes(place.Name);
                                    return (
                                        <motion.div
                                            key={idx}
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: idx * 0.05 }}
                                            className={`bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all border-2 ${isSelected ? 'border-teal transform scale-105' : 'border-transparent'
                                                }`}
                                            onClick={() => togglePlaceSelection(place.Name)}
                                        >
                                            <div className="h-32 bg-gray-200 relative">
                                                {/* Placeholder for image if we had URLs */}
                                                <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-4xl">
                                                    🏞️
                                                </div>
                                                <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded-lg text-xs font-bold shadow-sm">
                                                    {place.Type}
                                                </div>
                                            </div>
                                            <div className="p-4">
                                                <div className="flex justify-between items-start mb-2">
                                                    <h3 className="font-bold text-navy leading-tight">{place.Name}</h3>
                                                    <div className="flex items-center bg-sand px-1.5 py-0.5 rounded text-xs font-bold text-navy">
                                                        ★ {place.Google_review_rating}
                                                        <span className="text-gray-500 font-normal ml-1">({place.Number_of_google_review_in_lakhs}L)</span>
                                                    </div>
                                                </div>

                                                <div className="space-y-1 text-xs text-gray-600 mb-4">
                                                    <p>⏱️ {place.time_needed_to_visit_hrs} hrs needed</p>
                                                    <p>💰 ₹{place.Entrance_Fee_INR === 0 ? 'Free' : place.Entrance_Fee_INR}</p>
                                                    <p>🗓️ Best Time: {place.Best_Time_to_visit}</p>
                                                    {place.Establishment_Year !== 'Unknown' && <p>🏛️ Est. {place.Establishment_Year}</p>}
                                                </div>

                                                <button
                                                    className={`w-full py-2 rounded-xl font-bold transition-colors ${isSelected ? 'bg-teal text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                        }`}
                                                >
                                                    {isSelected ? 'Selected ✓' : 'Add to Itinerary'}
                                                </button>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Floating Action Bar */}
                <AnimatePresence>
                    {selectedPlaces.length > 0 && (
                        <motion.div
                            initial={{ y: 100 }}
                            animate={{ y: 0 }}
                            exit={{ y: 100 }}
                            className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-navy text-white px-8 py-4 rounded-full shadow-2xl z-50 flex items-center gap-6"
                        >
                            <div>
                                <span className="font-bold text-teal text-xl">{selectedPlaces.length}</span> places selected
                            </div>
                            <button
                                onClick={handleCreateTrip}
                                className="bg-teal text-white px-6 py-2 rounded-xl font-bold hover:bg-white hover:text-teal transition-colors"
                            >
                                Generate Itinerary
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default TripPlanner;
