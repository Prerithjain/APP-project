import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import axios from 'axios';

const COLORS = ['#233048', '#8aa6a2', '#e7dccb', '#f2a08a', '#FF8042'];

const Expenses = () => {
    const [expenses, setExpenses] = useState([]);
    const [newExpense, setNewExpense] = useState({ category: 'Food', amount: '', note: '' });
    const [tripId, setTripId] = useState(1); // Mock trip ID

    useEffect(() => {
        fetchExpenses();
    }, []);

    const fetchExpenses = async () => {
        try {
            const res = await axios.get(`http://localhost:8000/api/expenses/trip/${tripId}`);
            setExpenses(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:8000/api/expenses', {
                trip_id: tripId,
                user_id: 1, // Mock user
                category: newExpense.category,
                amount: parseFloat(newExpense.amount),
                currency: 'INR',
                date: new Date().toISOString(),
                note: newExpense.note
            });
            setNewExpense({ category: 'Food', amount: '', note: '' });
            fetchExpenses();
        } catch (err) {
            console.error(err);
        }
    };

    const exportPDF = () => {
        const input = document.getElementById('expense-report');
        html2canvas(input).then((canvas) => {
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF();
            pdf.addImage(imgData, 'PNG', 10, 10, 190, 0);
            pdf.save("voyago_expenses.pdf");
        });
    };

    const chartData = expenses.reduce((acc, curr) => {
        const found = acc.find(x => x.name === curr.category);
        if (found) found.value += curr.amount;
        else acc.push({ name: curr.category, value: curr.amount });
        return acc;
    }, []);

    return (
        <div className="min-h-screen bg-sand p-8">
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">

                {/* Left: Add Expense & List */}
                <div className="space-y-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-2xl shadow-xl p-6"
                    >
                        <h2 className="text-2xl font-bold text-navy mb-4">Add Expense</h2>
                        <form onSubmit={handleAdd} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <select
                                    className="p-3 bg-gray-50 rounded-xl border"
                                    value={newExpense.category}
                                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                                >
                                    <option>Food</option>
                                    <option>Transport</option>
                                    <option>Accommodation</option>
                                    <option>Activities</option>
                                    <option>Shopping</option>
                                </select>
                                <input
                                    type="number"
                                    placeholder="Amount"
                                    className="p-3 bg-gray-50 rounded-xl border"
                                    value={newExpense.amount}
                                    onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                                    required
                                />
                            </div>
                            <input
                                type="text"
                                placeholder="Note"
                                className="w-full p-3 bg-gray-50 rounded-xl border"
                                value={newExpense.note}
                                onChange={(e) => setNewExpense({ ...newExpense, note: e.target.value })}
                            />
                            <button type="submit" className="w-full btn-primary">Add Expense</button>
                        </form>
                    </motion.div>

                    <div className="bg-white rounded-2xl shadow-xl p-6 max-h-96 overflow-y-auto">
                        <h3 className="text-xl font-bold text-navy mb-4">History</h3>
                        <ul className="space-y-3">
                            {expenses.map((exp, i) => (
                                <li key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                                    <div>
                                        <span className="font-bold text-navy">{exp.category}</span>
                                        <p className="text-xs text-gray-500">{exp.note}</p>
                                    </div>
                                    <span className="font-bold text-teal">₹{exp.amount}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* Right: Chart & Report */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-white rounded-2xl shadow-xl p-8"
                    id="expense-report"
                >
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-navy">Expense Breakdown</h2>
                        <button onClick={exportPDF} className="btn-secondary text-sm">Export PDF</button>
                    </div>

                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="mt-8 text-center">
                        <p className="text-gray-500">Total Spent</p>
                        <p className="text-4xl font-bold text-navy">
                            ₹{expenses.reduce((sum, item) => sum + item.amount, 0)}
                        </p>
                    </div>
                </motion.div>

            </div>
        </div>
    );
};

export default Expenses;
