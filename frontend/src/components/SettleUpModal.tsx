import React, { useState } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

interface Member {
    id: number;
    username: string;
    avatar_url?: string;
}

interface SettleUpModalProps {
    groupId: number;
    members: Member[];
    onClose: () => void;
    onSuccess: () => void;
}

const SettleUpModal: React.FC<SettleUpModalProps> = ({ groupId, members, onClose, onSuccess }) => {
    const { user } = useAuth();
    const [payeeId, setPayeeId] = useState<string>('');
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [step, setStep] = useState<'select' | 'confirm'>('select');

    // Filter out current user from payee list
    const otherMembers = members.filter(m => m.id !== user?.id);

    const handleNext = (e: React.FormEvent) => {
        e.preventDefault();
        if (!payeeId || !amount) {
            setError("Please fill in all fields");
            return;
        }
        setStep('confirm');
        setError('');
    };

    const handleSubmit = async () => {
        setLoading(true);
        setError('');

        try {
            await api.post('/settlements/', {
                group_id: groupId,
                payee_id: parseInt(payeeId),
                amount: parseFloat(amount)
            });
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.response?.data?.detail || "Failed to settle up");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 transform transition-all scale-100">
                <h3 className="text-xl font-bold mb-4">Settle Up</h3>

                {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}

                {step === 'select' ? (
                    <form onSubmit={handleNext} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Paying to</label>
                            <select
                                className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                                value={payeeId}
                                onChange={e => setPayeeId(e.target.value)}
                                required
                            >
                                <option value="">Select a friend</option>
                                {otherMembers.map(member => (
                                    <option key={member.id} value={member.id}>
                                        {member.username}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                            <input
                                type="number"
                                step="0.01"
                                className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                placeholder="0.00"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                required
                            />
                        </div>

                        <div className="pt-4 flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 bg-gray-100 text-gray-700 font-bold py-2.5 rounded-xl hover:bg-gray-200 transition"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="flex-1 bg-indigo-600 text-white font-bold py-2.5 rounded-xl hover:bg-indigo-700 transition shadow"
                            >
                                Review Payment
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="space-y-6">
                        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl text-center">
                            <p className="text-sm text-yellow-800 mb-1 uppercase font-bold tracking-wide">Confirmation</p>
                            <p className="text-gray-700">
                                You are recording a payment of <br />
                                <span className="text-2xl font-bold text-gray-900">${parseFloat(amount).toFixed(2)}</span>
                                <br /> to <span className="font-bold">{members.find(m => m.id === parseInt(payeeId))?.username}</span>
                            </p>
                        </div>
                        <p className="text-xs text-gray-500 text-center">
                            This will add a settlement transaction to the group. Ensure you have actually paid them (e.g. via Cash, Venmo, Zelle).
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setStep('select')}
                                className="flex-1 bg-gray-100 text-gray-700 font-bold py-2.5 rounded-xl hover:bg-gray-200 transition"
                            >
                                Back
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="flex-1 bg-green-500 text-white font-bold py-2.5 rounded-xl hover:bg-green-600 transition shadow disabled:opacity-50"
                            >
                                {loading ? 'Processing...' : 'Confirm Payment'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SettleUpModal;
