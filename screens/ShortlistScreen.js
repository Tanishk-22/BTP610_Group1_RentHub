import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  FlatList,
  SafeAreaView,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native'; // reference from: https://reactnavigation.org/docs/use-focus-effect/
import { db } from '../config/FirebaseConfig';
import { collection, getDocs, query, where, doc, getDoc, deleteDoc } from 'firebase/firestore';
import { AuthContext } from '../context/AuthContext';
import PropertyCard from '../components/PropertyCard';

const ShortlistScreen = ({ navigation }) => {
  const [shortlistedProperties, setShortlistedProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);


  useFocusEffect(
    React.useCallback(() => {
      fetchShortlistedProperties();
    }, [])
  );

  const fetchShortlistedProperties = async () => {
    try {
      const shortlistQuery = query(
        collection(db, 'shortlist'),
        where('userId', '==', user.uid)
      );
      const shortlistSnapshot = await getDocs(shortlistQuery);
      
      if (shortlistSnapshot.empty) {
        setShortlistedProperties([]);
        setLoading(false);
        return;
      }

      const properties = [];
      for (const shortlistDoc of shortlistSnapshot.docs) {
        const shortlistData = shortlistDoc.data();
        const propertyDoc = await getDoc(doc(db, 'properties', shortlistData.propertyId));
        
        if (propertyDoc.exists()) {
          const propertyData = { id: propertyDoc.id, ...propertyDoc.data() };
          if (propertyData.isListed) {
            properties.push({
              ...propertyData,
              shortlistId: shortlistDoc.id,
            });
          }
        }
      }

      setShortlistedProperties(properties);
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch shortlisted properties');
      console.error('Error fetching shortlisted properties:', error);
    }
    setLoading(false);
  };

  const removeFromShortlist = async (property) => {
    Alert.alert(
      'Remove from Shortlist',
      `Are you sure you want to remove "${property.title}" from your shortlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'shortlist', property.shortlistId));
              setShortlistedProperties(prev => 
                prev.filter(p => p.id !== property.id)
              );
              Alert.alert('Success', 'Property removed from shortlist');
            } catch (error) {
              Alert.alert('Error', 'Failed to remove property from shortlist');
              console.error('Error removing from shortlist:', error);
            }
          },
        },
      ]
    );
  };

  const clearAllShortlist = async () => {
    if (shortlistedProperties.length === 0) return;

    Alert.alert(
      'Clear Shortlist',
      'Are you sure you want to remove all properties from your shortlist?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              const shortlistQuery = query(
                collection(db, 'shortlist'),
                where('userId', '==', user.uid)
              );
              const snapshot = await getDocs(shortlistQuery);
              
              const deletePromises = snapshot.docs.map(doc => 
                deleteDoc(doc.ref)
              );
              
              await Promise.all(deletePromises);
              setShortlistedProperties([]);
              Alert.alert('Success', 'Shortlist cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear shortlist');
              console.error('Error clearing shortlist:', error);
            }
          },
        },
      ]
    );
  };



  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#330000" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Shortlist</Text>
        {shortlistedProperties.length > 0 && (
          <TouchableOpacity onPress={clearAllShortlist}>
            <Text style={styles.clearButton}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading shortlist...</Text>
        </View>
      ) : shortlistedProperties.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>
            Your shortlist is empty.{'\n'}
            Start browsing properties to add them to your shortlist!
          </Text>
          <TouchableOpacity
            style={styles.browseButton}
            onPress={() => navigation.navigate('PropertyList')}
          >
            <Text style={styles.browseButtonText}>Browse Properties</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.countContainer}>
            <Text style={styles.countText}>
              {shortlistedProperties.length} {shortlistedProperties.length === 1 ? 'property' : 'properties'} shortlisted
            </Text>
          </View>
          
          <FlatList
            data={shortlistedProperties}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.propertyContainer}>
                <PropertyCard
                  property={item}
                  userRole="tenant"
                  onPress={() => navigation.navigate('PropertyDetail', { 
                    property: item, 
                    userRole: 'tenant' 
                  })}
                />
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeFromShortlist(item)}
                >
                  <Text style={styles.removeButtonText}>Remove from Shortlist</Text>
                </TouchableOpacity>
              </View>
            )}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        </>
      )}
    </SafeAreaView>
  );
};

const styles =
  StyleSheet.create({
    container: {
      paddingTop: StatusBar.currentHeight,
      flex: 1,
      backgroundColor: '#fff',
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: '#D09683',
      backgroundColor: '#330000',
    },
    backButton: {
      color: '#D09683',
      fontSize: 16,
      fontWeight: '600',
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#fff',
    },
    clearButton: {
      color: '#D09683',
      fontSize: 16,
      fontWeight: '600',
    },
    centerContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 40,
    },
    loadingText: {
      fontSize: 16,
      color: '#73605B',
    },
    emptyText: {
      fontSize: 16,
      textAlign: 'center',
      color: '#73605B',
      lineHeight: 24,
      marginBottom: 30,
    },
    browseButton: {
      backgroundColor: '#330000',
      paddingHorizontal: 30,
      paddingVertical: 15,
      borderRadius: 8,
    },
    browseButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: 'bold',
    },
    countContainer: {
      paddingHorizontal: 20,
      paddingVertical: 15,
      backgroundColor: '#f8f8f8',
      borderBottomWidth: 1,
      borderBottomColor: '#D09683',
    },
    countText: {
      fontSize: 14,
      color: '#73605B',
      fontWeight: '500',
    },
    listContainer: {
      paddingHorizontal: 10,
    },
    propertyContainer: {
      marginBottom: 10,
    },
    removeButton: {
      backgroundColor: '#73605B',
      marginHorizontal: 20,
      marginTop: -10,
      marginBottom: 10,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
    },
    removeButtonText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: 'bold',
    },
  });

export default ShortlistScreen;