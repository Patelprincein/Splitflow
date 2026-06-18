import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const ProfileSettings: React.FC = () => {
    const { user, fetchUser } = useAuth(); // fetchUser updates user state
    const navigate = useNavigate();

    const [currency, setCurrency] = useState(user?.currency || 'USD');
    const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
    const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');

        try {
            await api.put('/users/me', {
                currency,
                avatar_url: avatarUrl,
                timezone
            });
            await fetchUser(); // Updates the user in global context
            setMessage('Profile updated successfully!');
        } catch (error) {
            console.error(error);
            setMessage('Failed to update profile.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-4">
                <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-800">
                    ← Back
                </button>
                <h1 className="text-xl font-bold">Profile Settings</h1>
            </div>

            <div className="flex-1 p-6 max-w-md mx-auto w-full">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="text-center mb-6">
                        <div className="w-24 h-24 bg-indigo-100 rounded-full mx-auto flex items-center justify-center text-4xl mb-3 overflow-hidden">
                            {avatarUrl ? <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : user?.username[0]}
                        </div>
                        <h2 className="text-xl font-bold">{user?.username}</h2>
                        <p className="text-gray-500">{user?.email}</p>
                    </div>

                    {message && (
                        <div className={`p-4 rounded-xl mb-6 text-sm ${message.includes('success') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                            {message}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Avatar URL</label>
                            <input
                                type="url"
                                className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                placeholder="https://..."
                                value={avatarUrl}
                                onChange={e => setAvatarUrl(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Default Currency</label>
                            <select
                                className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                                value={currency}
                                onChange={e => setCurrency(e.target.value)}
                            >
                                <option value="USD">USD ($)</option>
                                <option value="EUR">EUR (€)</option>
                                <option value="GBP">GBP (£)</option>
                                <option value="INR">INR (₹)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
                            <input
                                type="text"
                                className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                value={timezone}
                                onChange={e => setTimezone(e.target.value)}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition shadow disabled:opacity-50 mt-4"
                        >
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ProfileSettings;
