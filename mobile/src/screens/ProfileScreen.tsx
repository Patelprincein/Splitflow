import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import api from '../api';

export default function ProfileScreen({ navigation }: any) {
    const [currency, setCurrency] = useState('USD');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        setLoading(true);
        try {
            await api.put('/users/me', {
                currency,
                avatar_url: avatarUrl
            });
            Alert.alert("Success", "Profile updated!");
        } catch (error) {
            Alert.alert("Error", "Failed to update profile");
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.avatar}>
                    {avatarUrl ?
                        <Image source={{ uri: avatarUrl }} style={styles.avatarImg} /> :
                        <Text style={styles.avatarText}>Data</Text>
                    }
                </View>
                <Text style={styles.title}>Update Profile</Text>
            </View>

            <Text style={styles.label}>Avatar URL</Text>
            <TextInput
                style={styles.input}
                placeholder="https://example.com/me.jpg"
                value={avatarUrl}
                onChangeText={setAvatarUrl}
                autoCapitalize="none"
            />

            <Text style={styles.label}>Currency</Text>
            <TextInput
                style={styles.input}
                placeholder="USD"
                value={currency}
                onChangeText={setCurrency}
            />

            <TouchableOpacity style={styles.button} onPress={handleSave} disabled={loading}>
                <Text style={styles.buttonText}>{loading ? "Saving..." : "Save Changes"}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.button, styles.logoutButton]} onPress={() => navigation.navigate('Login')}>
                <Text style={[styles.buttonText, styles.logoutText]}>Logout</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#fff' },
    header: { alignItems: 'center', marginBottom: 30 },
    avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#e0e7ff', justifyContent: 'center', alignItems: 'center', marginBottom: 15, overflow: 'hidden' },
    avatarImg: { width: '100%', height: '100%' },
    avatarText: { fontSize: 24, color: '#4338ca', fontWeight: 'bold' },
    title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
    label: { fontSize: 14, fontWeight: 'bold', marginBottom: 5, color: '#64748b' },
    input: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, marginBottom: 20, fontSize: 16 },
    button: { backgroundColor: '#4f46e5', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 15 },
    buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    logoutButton: { backgroundColor: '#fee2e2' },
    logoutText: { color: '#ef4444' }
});
