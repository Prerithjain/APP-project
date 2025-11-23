import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';

const TripDetails = () => {
    const { id } = useParams();
    const [trip, setTrip] = useState(null);

    useEffect(() => {
        // In a real app, we'd have a specific endpoint for getting a single trip
        // For now, we'll fetch all user trips and filter (not efficient but works for lite version)
        // Or better, let's assume we can pass state or just fetch user trips.
        // Let's rely on the user ID from cookie.
        const u = document.cookie.split('; ').find(row => row.startsWith('session_user='));
        if (u) {
            const userId = u.split('=')[1];
            fetchTrip(userId);
        }
    }, [id]);

    const fetchTrip = async (userId) => {
        try {
            const res = await axios.get(`http://localhost:8000/api/trips/user/${userId}`);
            const found = res.data.find(t => t.id === parseInt(id));
            setTrip(found);
        } catch (err) {
            console.error(err);
        }
    };

    if (!trip) return <div className="min-h-screen bg-sand p-8 text-center">Loading...</div>;

    return (
        <div className="min-h-screen bg-sand">
            <Navbar />
            <div className="max-w-4xl mx-auto p-8">
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-navy mb-2">{trip.destination} Itinerary</h1>
                            <p className="text-gray-600">
                                {trip.num_days} Days • {trip.travel_mode} • Budget: ₹{trip.budget}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm text-gray-500">Total Cost</p>
                            <p className="text-3xl font-bold text-teal">₹{trip.total_cost?.toLocaleString()}</p>
                        </div>
                    </div>

                    <div className="prose max-w-none">
                        <div dangerouslySetInnerHTML={{ __html: trip.itinerary_html }} />
                    </div>

                    <div className="mt-8 flex justify-end">
                        <Link to="/dashboard" className="btn-secondary">Back to Dashboard</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TripDetails;
