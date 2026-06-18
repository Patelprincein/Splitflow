import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import api from '../api';

export default function AddExpenseScreen({ route, navigation }: any) {
    const { groupId } = route.params;
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!description || !amount) {
            Alert.alert("Error", "Please fill all fields");
            return;
        }

        setLoading(true);
        try {
            await api.post('/expenses/', {
                description,
                amount: parseFloat(amount),
                group_id: groupId,
                split_type: "EQUAL",
                splits: []
            });
            navigation.goBack();
            // In a real app, we'd trigger a refresh event
        } catch (error: any) {
            Alert.alert("Error", "Failed to add expense");
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.label}>Description</Text>
            <TextInput
                style={styles.input}
                placeholder="What is this for?"
                value={description}
                onChangeText={setDescription}
            />

            <Text style={styles.label}>Amount ($)</Text>
            <TextInput
                style={styles.input}
                placeholder="0.00"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
            />

            <TouchableOpacity style={styles.button} onPress={handleSave} disabled={loading}>
                <Text style={styles.buttonText}>{loading ? "Saving..." : "Save Expense"}</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#fff' },
    label: { fontSize: 14, fontWeight: 'bold', marginBottom: 5, color: '#334155' },
    input: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, marginBottom: 20, fontSize: 16 },
    button: { backgroundColor: '#6366f1', padding: 15, borderRadius: 8, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
