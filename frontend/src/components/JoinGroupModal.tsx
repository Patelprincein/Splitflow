import React, { useState } from 'react';
import api from '../api';

interface JoinGroupModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

const JoinGroupModal: React.FC<JoinGroupModalProps> = ({ onClose, onSuccess }) => {
    const [inviteCode, setInviteCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (!inviteCode.trim()) {
            setError("Please enter a code");
            setLoading(false);
            return;
        }

        try {
            // Using query param as defined in backend: /groups/join?invite_code=XXXX
            await api.post(`/groups/join?invite_code=${inviteCode}`);
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to join group. Check the code.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl transition-all">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-800">Join a Group</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm font-medium">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Invite Code</label>
                        <input
                            type="text"
                            value={inviteCode}
                            onChange={(e) => setInviteCode(e.target.value)}
                            className="w-full px-4 py-3 text-center text-2xl tracking-widest uppercase font-mono rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                            placeholder="A1B2C3D4"
                            maxLength={8}
                            required
                        />
                        <p className="text-xs text-center text-gray-400 mt-2">Ask your friend for the code shown in their group details.</p>
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition shadow-lg disabled:opacity-50"
                        >
                            {loading ? 'Joining...' : 'Join Group'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default JoinGroupModal;
