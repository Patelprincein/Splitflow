import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import ExpenseModal from '../components/ExpenseModal';
import SettleUpModal from '../components/SettleUpModal';
import SimplifiedDebts from '../components/SimplifiedDebts';

interface ActivityLog {
    id: number;
    action: string;
    details: string;
    created_at: string;
    user_id: number;
}

interface Expense {
    id: number;
    description: string;
    amount: number;
    currency: string;
    payer_id: number;
    date: string;
    split_type: string;
    splits: any[];
}

interface Group {
    id: number;
    name: string;
    description: string;
    cover_photo_url: string;
    invite_code: string;
    creator_id?: number;
    members: { id: number; username: string; avatar_url?: string }[];
}

const GroupDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [group, setGroup] = useState<Group | null>(null);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [activity, setActivity] = useState<ActivityLog[]>([]);
    const [debts, setDebts] = useState<any[]>([]); // New state for debts
    const [currentBalance, setCurrentBalance] = useState<{ amount: number, status: 'owe' | 'owed' | 'settled' }>({ amount: 0, status: 'settled' });
    const [activeTab, setActiveTab] = useState<'overview' | 'expenses' | 'activity'>('overview');
    const [loading, setLoading] = useState(true);

    // Modals
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [editingExpense, setEditingExpense] = useState<Expense | undefined>(undefined);
    const [showSettleUp, setShowSettleUp] = useState(false);

    useEffect(() => {
        fetchGroupData();
        const interval = setInterval(fetchGroupData, 5000); // Poll every 5 seconds
        return () => clearInterval(interval);
    }, [id]);

    const fetchGroupData = async () => {
        try {
            const [groupRes, expRes, actRes, debtRes] = await Promise.all([
                api.get(`/groups/`),
                api.get(`/expenses/group/${id}`),
                api.get(`/groups/${id}/activity`),
                api.get(`/groups/${id}/debts`)
            ]);

            const foundGroup = groupRes.data.find((g: any) => g.id === Number(id));
            setGroup(foundGroup);
            setExpenses(expRes.data);
            setActivity(actRes.data);
            setDebts(debtRes.data);

            // Calculate current user's net balance
            let net = 0;
            debtRes.data.forEach((d: any) => {
                if (d.to_id === user?.id) net += d.amount;
                if (d.from_id === user?.id) net -= d.amount;
            });

            if (net > 0.01) setCurrentBalance({ amount: net, status: 'owed' });
            else if (net < -0.01) setCurrentBalance({ amount: Math.abs(net), status: 'owe' });
            else setCurrentBalance({ amount: 0, status: 'settled' });

        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteGroup = async () => {
        if (!window.confirm("DANGER: Are you sure you want to delete this group? All expenses, debts, and history will be permanently erased. This cannot be undone.")) {
            return;
        }
        try {
            await api.delete(`/groups/${id}`);
            navigate('/');
        } catch (error) {
            console.error(error);
            alert("Failed to delete group");
        }
    };

    const handleEditExpense = (expense: Expense) => {
        setEditingExpense(expense);
        setShowExpenseModal(true);
    };

    const handleCloseExpenseModal = () => {
        setShowExpenseModal(false);
        setEditingExpense(undefined);
    };

    const handleDeleteExpense = async (expenseId: number) => {
        if (!window.confirm("Are you sure you want to delete this expense? This cannot be undone.")) {
            return;
        }

        try {
            await api.delete(`/expenses/${expenseId}`);
            fetchGroupData(); // Refresh list
        } catch (error) {
            console.error("Failed to delete expense", error);
            alert("Failed to delete expense");
        }
    };

    const getUserName = (userId: number) => {
        if (userId === user?.id) return 'You';
        const member = group?.members.find(m => m.id === userId);
        return member ? member.username : `User #${userId}`;
    };

    if (loading) return <div className="p-10 text-center">Loading...</div>;
    if (!group) return <div className="p-10 text-center">Group not found</div>;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-800">
                        ← Back
                    </button>
                    <h1 className="text-xl font-bold">{group.name}</h1>
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-500">
                        Code: {group.invite_code}
                    </span>
                </div>
                {/* Delete Group Button - Only for Creator */}
                {user?.id === group.creator_id && (
                    <button
                        onClick={handleDeleteGroup}
                        className="text-red-500 hover:text-red-700 text-sm font-bold border border-red-200 hover:bg-red-50 px-3 py-1.5 rounded-lg transition"
                    >
                        Delete Group
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="bg-white px-6 flex gap-6 text-sm font-medium text-gray-500 border-b border-gray-200">
                <button
                    onClick={() => setActiveTab('overview')}
                    className={`py-3 border-b-2 ${activeTab === 'overview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-gray-800'}`}
                >
                    Overview
                </button>
                <button
                    onClick={() => setActiveTab('expenses')}
                    className={`py-3 border-b-2 ${activeTab === 'expenses' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-gray-800'}`}
                >
                    Expenses
                </button>
                <button
                    onClick={() => setActiveTab('activity')}
                    className={`py-3 border-b-2 ${activeTab === 'activity' ? 'border-indigo-600 text-indigo-600' : 'border-transparent hover:text-gray-800'}`}
                >
                    Activity
                </button>
            </div>

            {/* Content */}
            <div className="p-6 max-w-4xl mx-auto w-full">
                {activeTab === 'overview' && (
                    <div className="grid gap-6">
                        <div className={`rounded-2xl p-6 text-white shadow-lg transition-colors ${currentBalance.status === 'owe' ? 'bg-gradient-to-br from-red-500 to-orange-600' : currentBalance.status === 'owed' ? 'bg-gradient-to-br from-green-500 to-emerald-600' : 'bg-gradient-to-br from-indigo-500 to-purple-600'}`}>
                            <h2 className="text-2xl font-bold mb-2">Total Balance</h2>

                            {currentBalance.status === 'settled' ? (
                                <p className="opacity-90 text-lg">You are all settled up! 🎉</p>
                            ) : currentBalance.status === 'owed' ? (
                                <p className="opacity-90 text-lg">You are owed <span className="font-bold text-2xl">${currentBalance.amount.toFixed(2)}</span></p>
                            ) : (
                                <p className="opacity-90 text-lg">You owe <span className="font-bold text-2xl">${currentBalance.amount.toFixed(2)}</span> in total</p>
                            )}

                            <div className="mt-6 flex gap-3">
                                <button onClick={() => setShowExpenseModal(true)} className="bg-white/20 hover:bg-white/30 backdrop-blur px-4 py-2 rounded-lg text-sm font-bold transition">
                                    Add Expense
                                </button>
                                <button onClick={() => setShowSettleUp(true)} className="bg-white text-indigo-600 px-4 py-2 rounded-lg text-sm font-bold shadow hover:bg-gray-50 transition">
                                    Settle Up
                                </button>
                            </div>
                        </div>

                        <SimplifiedDebts debts={debts} currentUserId={user?.id} />
                    </div>
                )}

                {activeTab === 'expenses' && (
                    <div className="space-y-4">
                        <button onClick={() => setShowExpenseModal(true)} className="w-full py-3 border-2 border-dashed border-indigo-200 text-indigo-500 rounded-xl font-bold hover:bg-indigo-50 transition">
                            + Add Expense
                        </button>
                        {expenses.length === 0 ? (
                            <div className="text-center py-10 text-gray-400">No expenses yet</div>
                        ) : (
                            expenses.map(expense => (
                                <div key={expense.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center group">
                                    <div className="flex gap-4 items-center">
                                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-xl">
                                            🧾
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-800">{expense.description}</h3>
                                            <p className="text-xs text-gray-500">Paid by {getUserName(expense.payer_id)}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <span className="block font-bold text-gray-800">
                                                {expense.currency === 'USD' ? '$' : expense.currency === 'EUR' ? '€' : expense.currency === 'GBP' ? '£' : expense.currency}
                                                {expense.amount}
                                            </span>
                                            <span className="text-xs text-gray-400">{new Date(expense.date).toLocaleDateString()}</span>
                                        </div>

                                        {/* Edit & Delete Buttons (Only visible if you paid) */}
                                        {expense.payer_id === user?.id && (
                                            <div className="flex gap-1 hidden group-hover:flex">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleEditExpense(expense); }}
                                                    className="p-2 text-gray-400 hover:text-indigo-600 transition hover:bg-indigo-50 rounded-lg"
                                                    title="Edit Expense"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleDeleteExpense(expense.id); }}
                                                    className="p-2 text-gray-400 hover:text-red-600 transition hover:bg-red-50 rounded-lg"
                                                    title="Delete Expense"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === 'activity' && (
                    <div className="space-y-6 relative border-l-2 border-gray-200 ml-4 pl-8 py-2">
                        {activity.map(log => (
                            <div key={log.id} className="relative">
                                <div className="absolute -left-[41px] top-1 w-6 h-6 bg-gray-200 rounded-full border-4 border-gray-50"></div>
                                <p className="text-sm text-gray-800">
                                    <span className="font-bold">{getUserName(log.user_id)}</span> {log.details}
                                </p>
                                <span className="text-xs text-gray-400">{new Date(log.created_at).toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showExpenseModal && group && (
                <ExpenseModal
                    groupId={group.id}
                    existingExpense={editingExpense}
                    onClose={handleCloseExpenseModal}
                    onSuccess={fetchGroupData}
                />
            )}

            {showSettleUp && group && (
                <SettleUpModal
                    groupId={group.id}
                    members={group.members}
                    onClose={() => setShowSettleUp(false)}
                    onSuccess={fetchGroupData}
                />
            )}
        </div>
    );
};

export default GroupDetails;
