import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import api from '../api';

export default function GroupDetailScreen({ route, navigation }: any) {
    const { groupId, groupName } = route.params;
    const [expenses, setExpenses] = useState<any[]>([]);
    const [activity, setActivity] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState('expenses');

    useEffect(() => {
        navigation.setOptions({ title: groupName });
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [expRes, actRes] = await Promise.all([
                api.get(`/expenses/group/${groupId}`),
                api.get(`/groups/${groupId}/activity`)
            ]);
            setExpenses(expRes.data);
            setActivity(actRes.data);
        } catch (error) {
            console.error(error);
        }
    };

    const renderExpense = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.description}</Text>
            <Text style={styles.cardAmount}>${item.amount}</Text>
        </View>
    );

    const renderLog = ({ item }: { item: any }) => (
        <View style={styles.logItem}>
            <Text style={styles.logText}>
                User {item.user_id} {item.details}
            </Text>
            <Text style={styles.logTime}>{new Date(item.created_at).toLocaleDateString()}</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.tabs}>
                <TouchableOpacity onPress={() => setActiveTab('expenses')} style={[styles.tab, activeTab === 'expenses' && styles.activeTab]}>
                    <Text style={[styles.tabText, activeTab === 'expenses' && styles.activeTabText]}>Expenses</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setActiveTab('activity')} style={[styles.tab, activeTab === 'activity' && styles.activeTab]}>
                    <Text style={[styles.tabText, activeTab === 'activity' && styles.activeTabText]}>Activity</Text>
                </TouchableOpacity>
            </View>

            {activeTab === 'expenses' ? (
                <>
                    <FlatList
                        data={expenses}
                        keyExtractor={item => item.id.toString()}
                        renderItem={renderExpense}
                        contentContainerStyle={styles.list}
                        ListEmptyComponent={<Text style={styles.empty}>No expenses yet</Text>}
                    />
                    <TouchableOpacity
                        style={styles.fab}
                        onPress={() => navigation.navigate('AddExpense', { groupId })}
                    >
                        <Text style={styles.fabText}>+</Text>
                    </TouchableOpacity>
                </>
            ) : (
                <FlatList
                    data={activity}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderLog}
                    contentContainerStyle={styles.list}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    tabs: { flexDirection: 'row', backgroundColor: '#fff', padding: 10 },
    tab: { flex: 1, padding: 10, alignItems: 'center' },
    activeTab: { borderBottomWidth: 2, borderBottomColor: '#6366f1' },
    tabText: { color: '#64748b', fontWeight: 'bold' },
    activeTabText: { color: '#6366f1' },
    list: { padding: 20 },
    card: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between' },
    cardTitle: { fontWeight: 'bold', fontSize: 16 },
    cardAmount: { fontWeight: 'bold', color: '#6366f1' },
    logItem: { marginBottom: 15, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: '#cbd5e1' },
    logText: { fontSize: 14, color: '#334155' },
    logTime: { fontSize: 12, color: '#94a3b8' },
    empty: { textAlign: 'center', marginTop: 50, color: '#94a3b8' },
    fab: {
        position: 'absolute', bottom: 30, right: 30,
        width: 60, height: 60, borderRadius: 30, backgroundColor: '#6366f1',
        justifyContent: 'center', alignItems: 'center', elevation: 5
    },
    fabText: { color: '#fff', fontSize: 32, marginTop: -4 }
});
