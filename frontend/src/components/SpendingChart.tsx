import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../api';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b', '#10b981'];

interface SpendingStats {
    total_spent: number;
    category_breakdown: { name: string; value: number }[];
}

const SpendingChart: React.FC = () => {
    const [stats, setStats] = useState<SpendingStats | null>(null);

    useEffect(() => {
        api.get('/users/me/stats').then(res => setStats(res.data)).catch(console.error);
    }, []);

    if (!stats || stats.total_spent === 0) return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-64 flex flex-col items-center justify-center text-gray-400">
            <p>No spending data yet</p>
        </div>
    );

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Spending Breakdown</h3>
            <div className="flex-1 min-h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={stats.category_breakdown}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                        >
                            {stats.category_breakdown.map((_entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-4 text-center">
                <span className="text-gray-500 text-sm">Total Spent</span>
                <p className="text-2xl font-bold text-indigo-600">${stats.total_spent.toFixed(2)}</p>
            </div>
        </div>
    );
};

export default SpendingChart;
