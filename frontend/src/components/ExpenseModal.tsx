import React, { useState, useEffect } from 'react';
import api from '../api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

interface ExpenseModalProps {
    groupId: number;
    existingExpense?: any; // If provided, we are in Edit Mode
    onClose: () => void;
    onSuccess: () => void;
}

interface GroupMember {
    id: number;
    username: string;
    avatar_url?: string;
}

interface Split {
    user_id: number;
    amount_owed: number;
    percentage?: number;
}

const ExpenseModal: React.FC<ExpenseModalProps> = ({ groupId, existingExpense, onClose, onSuccess }) => {
    const { showToast } = useToast();
    const { user } = useAuth();

    // Form State
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('USD'); // Default
    const [notes, setNotes] = useState('');
    const [splitType, setSplitType] = useState<'EQUAL' | 'EXACT' | 'PERCENTAGE'>('EQUAL');

    // Data State
    const [members, setMembers] = useState<GroupMember[]>([]);
    const [selectedMembers, setSelectedMembers] = useState<number[]>([]); // For Equal split subset
    const [exactAmounts, setExactAmounts] = useState<{ [key: number]: string }>({}); // For Exact split
    const [percentages, setPercentages] = useState<{ [key: number]: string }>({}); // For Percentage split

    const [loading, setLoading] = useState(false);
    const [fetchingMembers, setFetchingMembers] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchGroupMembers();
    }, [groupId]);

    // Pre-fill if editing
    useEffect(() => {
        if (existingExpense && !fetchingMembers && members.length > 0) {
            setDescription(existingExpense.description);
            setAmount(existingExpense.amount.toString());
            setCurrency(existingExpense.currency || 'USD');
            setNotes(existingExpense.notes || '');
            setSplitType(existingExpense.split_type as any);

            // Populate Splits
            if (existingExpense.split_type === 'EQUAL') {
                // Check which members are in the existing splits
                const involvedIds = existingExpense.splits.map((s: any) => s.user_id);
                setSelectedMembers(involvedIds);
            }
            else if (existingExpense.split_type === 'EXACT') {
                const amounts: any = {};
                existingExpense.splits.forEach((s: any) => {
                    amounts[s.user_id] = s.amount_owed.toString();
                });
                setExactAmounts(amounts);
            }
            else if (existingExpense.split_type === 'PERCENTAGE') {
                const percents: any = {};
                existingExpense.splits.forEach((s: any) => {
                    percents[s.user_id] = s.percentage?.toString() || '0';
                });
                setPercentages(percents);
            }
        }
    }, [existingExpense, fetchingMembers, members]);

    const fetchGroupMembers = async () => {
        try {
            const res = await api.get(`/groups/`);
            const group = res.data.find((g: any) => g.id === groupId);
            if (group) {
                setMembers(group.members);
                // Default: All selected (only if NOT editing)
                if (!existingExpense) {
                    setSelectedMembers(group.members.map((m: any) => m.id));
                    setCurrency(group.currency || 'USD'); // Inherit group currency
                }
            }
        } catch (err) {
            console.error("Failed to fetch members", err);
            setError("Failed to load group members");
        } finally {
            setFetchingMembers(false);
        }
    };

    const toggleMember = (id: number) => {
        if (selectedMembers.includes(id)) {
            setSelectedMembers(selectedMembers.filter(m => m !== id));
        } else {
            setSelectedMembers([...selectedMembers, id]);
        }
    };

    const handleExactChange = (id: number, value: string) => {
        setExactAmounts(prev => ({ ...prev, [id]: value }));
    };

    const handlePercentChange = (id: number, value: string) => {
        setPercentages(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const totalAmount = parseFloat(amount);
        if (isNaN(totalAmount) || totalAmount <= 0) {
            setError("Please enter a valid amount");
            setLoading(false);
            return;
        }

        let splits: Split[] = [];

        try {
            if (splitType === 'EQUAL') {
                if (selectedMembers.length === 0) {
                    throw new Error("Please select at least one person to split with");
                }
                splits = selectedMembers.map(id => ({
                    user_id: id,
                    amount_owed: 0 // Backend calculates
                }));
            }
            else if (splitType === 'EXACT') {
                let sum = 0;
                splits = members.map(m => {
                    const amt = parseFloat(exactAmounts[m.id] || '0');
                    sum += amt;
                    return { user_id: m.id, amount_owed: amt };
                }).filter(s => s.amount_owed > 0);

                if (Math.abs(sum - totalAmount) > 0.05) {
                    throw new Error(`Amounts sum to $${sum.toFixed(2)}, but total is $${totalAmount.toFixed(2)}`);
                }
            }
            else if (splitType === 'PERCENTAGE') {
                let sum = 0;
                splits = members.map(m => {
                    const pct = parseFloat(percentages[m.id] || '0');
                    sum += pct;
                    return { user_id: m.id, amount_owed: 0, percentage: pct };
                }).filter(s => s.percentage && s.percentage > 0);

                if (Math.abs(sum - 100) > 0.1) {
                    throw new Error(`Percentages sum to ${sum}%, must be 100%`);
                }
            }

            const payload = {
                description,
                amount: totalAmount,
                currency,
                group_id: groupId,
                split_type: splitType,
                notes,
                splits
            };

            if (existingExpense) {
                await api.put(`/expenses/${existingExpense.id}`, payload);
                showToast("Expense updated successfully!", "success");
            } else {
                await api.post('/expenses/', payload);
                showToast("Expense added successfully!", "success");
            }

            onSuccess();
            onClose();
        } catch (err: any) {
            const msg = err.response?.data?.detail || err.message || "Failed to save expense";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setLoading(false);
        }
    };

    const totalCalculated = () => {
        if (splitType === 'EXACT') {
            return Object.values(exactAmounts).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
        }
        if (splitType === 'PERCENTAGE') {
            return Object.values(percentages).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
        }
        return 0;
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-800">{existingExpense ? 'Edit Expense' : 'Add Expense'}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>

                <div className="overflow-y-auto p-6 flex-1">
                    {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                    placeholder="e.g. Dinner"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                                        placeholder="0.00"
                                        value={amount}
                                        onChange={e => setAmount(e.target.value)}
                                    />
                                </div>
                                <div className="w-24">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Curr</label>
                                    <select
                                        value={currency}
                                        onChange={e => setCurrency(e.target.value)}
                                        className="w-full border border-gray-300 rounded-xl px-2 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                                    >
                                        {['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'JPY'].map(c => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Split Method</label>
                            <div className="flex bg-gray-100 p-1 rounded-xl">
                                {['EQUAL', 'EXACT', 'PERCENTAGE'].map((type) => (
                                    <button
                                        key={type}
                                        onClick={() => setSplitType(type as any)}
                                        className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${splitType === type ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                    >
                                        {type === 'EQUAL' ? 'Equal (=)' : type === 'EXACT' ? 'Exact ($)' : 'Percent (%)'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                                {splitType === 'EQUAL' ? 'Select who splits this' : splitType === 'EXACT' ? 'Enter amounts' : 'Enter percentages'}
                            </h4>

                            {fetchingMembers ? (
                                <p className="text-gray-400 text-sm text-center">Loading members...</p>
                            ) : (
                                <div className="space-y-3">
                                    {members.map(member => (
                                        <div key={member.id} className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                {/* Logic for Equal: Checkbox */}
                                                {splitType === 'EQUAL' && (
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedMembers.includes(member.id)}
                                                        onChange={() => toggleMember(member.id)}
                                                        className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                )}
                                                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
                                                    {member.username[0].toUpperCase()}
                                                </div>
                                                <span className={`text-sm font-medium ${member.id === user?.id ? 'text-indigo-600' : 'text-gray-700'}`}>
                                                    {member.username} {member.id === user?.id && '(You)'}
                                                </span>
                                            </div>

                                            {/* Inputs for Exact/Percent */}
                                            {splitType === 'EXACT' && (
                                                <div className="relative w-24">
                                                    <span className="absolute left-3 top-2 text-gray-400">{currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : ''}</span>
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        value={exactAmounts[member.id] || ''}
                                                        onChange={(e) => handleExactChange(member.id, e.target.value)}
                                                        className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                                        placeholder="0.00"
                                                    />
                                                </div>
                                            )}
                                            {splitType === 'PERCENTAGE' && (
                                                <div className="relative w-20">
                                                    <input
                                                        type="number"
                                                        step="1"
                                                        value={percentages[member.id] || ''}
                                                        onChange={(e) => handlePercentChange(member.id, e.target.value)}
                                                        className="w-full pl-3 pr-6 py-1.5 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                                        placeholder="0"
                                                    />
                                                    <span className="absolute right-3 top-2 text-gray-400">%</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Summary Footer for Exact/Percent */}
                            {(splitType === 'EXACT' || splitType === 'PERCENTAGE') && (
                                <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between text-sm font-bold">
                                    <span>Total Entered:</span>
                                    <span className={`${(splitType === 'EXACT' && Math.abs(totalCalculated() - parseFloat(amount || '0')) > 0.05) ||
                                            (splitType === 'PERCENTAGE' && Math.abs(totalCalculated() - 100) > 0.1)
                                            ? 'text-red-500' : 'text-green-600'
                                        }`}>
                                        {splitType === 'EXACT' ? `${totalCalculated().toFixed(2)}` : `${totalCalculated()}%`}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-200 transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex-1 bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition shadow disabled:opacity-50"
                    >
                        {loading ? 'Save Expense' : 'Save Expense'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ExpenseModal;
