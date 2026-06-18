import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

import { useAuth } from '../context/AuthContext';
import CreateGroupModal from '../components/CreateGroupModal';
import JoinGroupModal from '../components/JoinGroupModal';
import SpendingChart from '../components/SpendingChart';

interface Group {
    id: number;
    name: string;
    description?: string;
    cover_photo_url?: string;
    currency?: string;
}

const Dashboard: React.FC = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [groups, setGroups] = useState<Group[]>([]);

    // Modals state
    const [showCreateGroup, setShowCreateGroup] = useState(false);
    const [showJoinGroup, setShowJoinGroup] = useState(false);

    useEffect(() => {
        fetchGroups();
    }, []);

    const fetchGroups = async () => {
        try {
            const res = await api.get('/groups/');
            setGroups(res.data);
        } catch (err) {
            console.error("Failed to fetch groups");
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Navbar */}
            <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold shadow-md">
                        S
                    </div>
                    <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                        SplitFlow
                    </h1>
                </div>

                <div className="flex items-center gap-4">
                    <span className="text-gray-600 font-medium hidden sm:block">Hi, {user?.username}</span>
                    <button
                        onClick={logout}
                        className="px-4 py-2 text-sm text-red-600 font-medium hover:bg-red-50 rounded-lg transition"
                    >
                        Logout
                    </button>
                </div>
            </nav>

            {/* Content */}
            <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Main Column */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Spending Chart Section */}
                    <SpendingChart />

                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-bold text-gray-800">Your Groups</h2>
                            <button
                                onClick={() => setShowCreateGroup(true)}
                                className="text-indigo-600 font-bold text-sm hover:underline"
                            >
                                + New Group
                            </button>
                        </div>

                        {groups.length === 0 ? (
                            <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-300">
                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                                    👋
                                </div>
                                <h3 className="text-lg font-bold text-gray-800 mb-2">No groups yet</h3>
                                <p className="text-gray-500 mb-6 max-w-xs mx-auto">Create a group to start sharing expenses with your friends or roommates.</p>
                                <button
                                    onClick={() => setShowCreateGroup(true)}
                                    className="text-indigo-600 font-bold hover:underline"
                                >
                                    Create your first group
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {groups.map(group => (
                                    <div key={group.id} onClick={() => navigate(`/groups/${group.id}`)} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition cursor-pointer group relative overflow-hidden">
                                        <div className="absolute top-0 right-0 p-2 opacity-50 text-xs font-bold text-gray-400">
                                            {group.currency || 'USD'}
                                        </div>
                                        <div className="h-32 bg-gradient-to-r from-indigo-100 to-purple-50 rounded-xl mb-4 flex items-center justify-center text-4xl overflow-hidden relative">
                                            {group.cover_photo_url ? (
                                                <img src={group.cover_photo_url} alt={group.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <span>🏷️</span>
                                            )}
                                        </div>
                                        <h3 className="text-lg font-bold text-gray-800 group-hover:text-indigo-600 transition">{group.name}</h3>
                                        {group.description && <p className="text-gray-500 text-sm mt-1 truncate">{group.description}</p>}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar Column */}
                <div className="space-y-6">
                    {/* Global Debts Summary */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="font-bold text-gray-800 mb-4">My Debts</h3>
                        <MyDebtsSummary />
                    </div>

                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="font-bold text-gray-800 mb-4">Quick Actions</h3>
                        <div className="space-y-3">
                            <button onClick={() => navigate('/profile')} className="w-full text-left p-3 rounded-xl hover:bg-gray-50 text-gray-600 font-medium transition flex items-center gap-3 border border-transparent hover:border-gray-200">
                                <span className="bg-indigo-100 p-2 rounded-lg text-indigo-600">👤</span>
                                Update Profile
                            </button>
                            <button
                                onClick={() => setShowJoinGroup(true)}
                                className="w-full text-left p-3 rounded-xl hover:bg-gray-50 text-gray-600 font-medium transition flex items-center gap-3 border border-transparent hover:border-gray-200"
                            >
                                <span className="bg-purple-100 p-2 rounded-lg text-purple-600">👥</span>
                                Join Group
                            </button>
                        </div>
                    </div>
                </div>

            </main>

            {/* Modals */}
            {showCreateGroup && (
                <CreateGroupModal
                    onClose={() => setShowCreateGroup(false)}
                    onSuccess={fetchGroups}
                />
            )}

            {showJoinGroup && (
                <JoinGroupModal
                    onClose={() => setShowJoinGroup(false)}
                    onSuccess={fetchGroups}
                />
            )}
        </div>
    );
};

// Internal Component for Dashboard Debts
const MyDebtsSummary: React.FC = () => {
    const { user } = useAuth();
    const [debts, setDebts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/groups/all/my_debts')
            .then(res => setDebts(res.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="text-gray-400 text-sm">Loading...</div>;
    if (debts.length === 0) return <div className="text-green-600 text-sm font-medium">You are all settled up! 🎉</div>;

    return (
        <div className="space-y-3">
            {debts.map((debt, i) => {
                const isMePayer = debt.from_id === user?.id; // I owe them
                const otherName = isMePayer ? debt.to_username : debt.from_username;
                const colorClass = isMePayer ? 'text-red-600 bg-red-50 border-red-100' : 'text-green-600 bg-green-50 border-green-100';

                return (
                    <div key={i} className={`p-3 rounded-xl border ${colorClass} flex justify-between items-center`}>
                        <div>
                            <p className="text-xs font-bold opacity-70 uppercase tracking-wide">
                                {isMePayer ? 'You owe' : 'Owes you'}
                            </p>
                            <p className="font-bold text-sm text-gray-800">{otherName}</p>
                            <p className="text-[10px] text-gray-400 truncate w-24">({debt.group_name})</p>
                        </div>
                        <span className={`font-bold text-lg ${isMePayer ? 'text-red-600' : 'text-green-600'}`}>
                            {debt.currency === 'EUR' ? '€' : debt.currency === 'GBP' ? '£' : '$'}{debt.amount}
                        </span>
                    </div>
                );
            })}
        </div>
    );
};

export default Dashboard;
