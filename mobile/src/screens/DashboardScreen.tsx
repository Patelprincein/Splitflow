import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import api from '../api';

export default function DashboardScreen({ navigation }: any) {
    const [groups, setGroups] = useState<any[]>([]);

    useEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={{ marginRight: 15 }}>
                    <Text style={{ fontSize: 24 }}>👤</Text>
                </TouchableOpacity>
            )
        });
        fetchGroups();
    }, []);

    const fetchGroups = async () => {
        try {
            const res = await api.get('/groups/');
            setGroups(res.data);
        } catch (err) {
            console.error(err);
        }
    }

    const renderGroup = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('GroupDetail', { groupId: item.id, groupName: item.name })}
        >
            <View style={styles.cardIcon}>
                <Text style={styles.iconText}>{item.name[0]}</Text>
            </View>
            <View>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardSub}>{item.description || 'No description'}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.header}>Your Groups</Text>
            {groups.length === 0 ? (
                <Text style={styles.empty}>No groups found</Text>
            ) : (
                <FlatList
                    data={groups}
                    keyExtractor={item => item.id.toString()}
                    renderItem={renderGroup}
                    contentContainerStyle={styles.list}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
        padding: 20,
    },
    header: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        color: '#1e293b',
    },
    list: {
        paddingBottom: 20,
    },
    empty: {
        textAlign: 'center',
        color: '#94a3b8',
        marginTop: 50,
    },
    card: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 15,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    cardIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#e0e7ff',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    iconText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#4f46e5',
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#334155',
    },
    cardSub: {
        color: '#64748b',
        fontSize: 14,
    },
});
