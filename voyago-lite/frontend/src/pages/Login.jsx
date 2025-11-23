import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import ThreeScene from '../components/ThreeScene';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [anim, setAnim] = useState('idle'); // 'look_back', 'cover_eyes', 'close_eyes', 'shake_head'
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setAnim('close_eyes');
        try {
            const res = await axios.post('http://localhost:8000/api/auth/login', { email, password });
            if (res.data.user) {
                // Success
                navigate('/dashboard');
            }
        } catch (err) {
            console.error(err);
            setAnim('shake_head');
            setTimeout(() => setAnim('idle'), 2000);
        }
    };

    return (
        <div className="min-h-screen bg-sand flex items-center justify-center p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden">

                {/* 3D Character Panel */}
                <div className="bg-navy p-8 flex flex-col items-center justify-center relative">
                    <h2 className="text-white text-3xl font-bold mb-4 z-10">Welcome Back!</h2>
                    <div className="w-full h-64 md:h-96">
                        {/* Placeholder model URL - user must replace */}
                        <ThreeScene
                            modelUrl="/models/teddy.glb"
                            animationName={anim}
                            scale={2}
                            position={[0, -1, 0]}
                        />
                    </div>
                    <p className="text-teal text-sm mt-4 text-center">
                        Watch Teddy react as you type!
                    </p>
                </div>

                {/* Login Form */}
                <div className="p-8 flex flex-col justify-center">
                    <h1 className="text-3xl font-bold text-navy mb-6">Login to Voyago</h1>
                    <form onSubmit={handleLogin} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Email</label>
                            <input
                                type="email"
                                className="mt-1 block w-full rounded-2xl border-gray-300 shadow-sm focus:border-teal focus:ring focus:ring-teal focus:ring-opacity-50 p-3 bg-gray-50"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onFocus={() => setAnim('look_back')}
                                onBlur={() => setAnim('idle')}
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Password</label>
                            <input
                                type="password"
                                className="mt-1 block w-full rounded-2xl border-gray-300 shadow-sm focus:border-teal focus:ring focus:ring-teal focus:ring-opacity-50 p-3 bg-gray-50"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onFocus={() => setAnim('cover_eyes')}
                                onBlur={() => setAnim('idle')}
                                required
                            />
                        </div>

                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            className="w-full btn-primary"
                        >
                            Sign In
                        </motion.button>
                    </form>
                    <div className="mt-4 text-center">
                        <p className="text-sm text-gray-600">
                            Don't have an account? <Link to="/signup" className="text-teal font-bold hover:underline">Sign Up</Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
