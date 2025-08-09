import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  FlatList,
  SafeAreaView,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native'; // reference from: https://reactnavigation.org/docs/use-focus-effect/
import { db } from '../config/FirebaseConfig';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { AuthContext } from '../context/AuthContext';
import PropertyCard from '../components/PropertyCard';

const PropertyListScreen = ({ navigation }) => {
  const [properties, setProperties] = useState([]);
  const [filteredProperties, setFilteredProperties] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const { user, userRole, logout } = useContext(AuthContext);

  useFocusEffect(
    React.useCallback(() => {
      fetchProperties();
    }, [userRole])
  );

  useEffect(() => {
    filterProperties();
  }, [properties, searchQuery]);

  const fetchProperties = async () => {
    try {
      let propertiesQuery;
      
      if (userRole === 'landlord') {
        propertiesQuery = query(
          collection(db, 'properties'),
          where('landlordId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
      } else {
        propertiesQuery = query(
          collection(db, 'properties'),
          where('isListed', '==', true),
          orderBy('createdAt', 'desc')
        );
      }

      const snapshot = await getDocs(propertiesQuery);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProperties(data);
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch properties');
      console.error('Error fetching properties:', error);
    }
    setLoading(false);
  };

  const filterProperties = () => {
    if (!searchQuery.trim()) {
      setFilteredProperties(properties);
      return;
    }

    const filtered = properties.filter(property =>
      property.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      property.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      property.city?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredProperties(filtered);
  };

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", onPress: logout }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#330000" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {userRole === 'landlord' ? 'My Properties' : 'Available Properties'}
        </Text>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search properties..."
          placeholderTextColor="#666"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading properties...</Text>
        </View>
      ) : filteredProperties.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>
            {userRole === 'landlord' 
              ? 'No properties found. Add your first property!' 
              : 'No properties available at the moment.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredProperties}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PropertyCard
              property={item}
              userRole={userRole}
              onPress={() => navigation.navigate('PropertyDetail', { 
                property: item, 
                userRole 
              })}
            />
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}

      <View style={styles.footer}>
        {userRole === 'landlord' && (
          <>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => navigation.navigate('AddProperty')}
            >
              <Text style={styles.addButtonText}>Add Property</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.requestsButton}
              onPress={() => navigation.navigate('Requests')}
            >
              <Text style={styles.requestsButtonText}>View Requests</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.mapButton}
              onPress={() => navigation.navigate('Map')}
            >
              <Text style={styles.mapButtonText}>View Map</Text>
            </TouchableOpacity>
          </>
        )}
        
        {userRole === 'tenant' && (
          <>
            <TouchableOpacity
              style={styles.shortlistButton}
              onPress={() => navigation.navigate('Shortlist')}
            >
              <Text style={styles.shortlistButtonText}>My Shortlist</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.mapButton}
              onPress={() => navigation.navigate('Map')}
            >
              <Text style={styles.mapButtonText}>View Map</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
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
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  logoutButton: {
    padding: 8,
  },
  logoutText: {
    color: '#D09683',
    fontSize: 16,
    fontWeight: '600',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
  },
  searchInput: {
    backgroundColor: '#f8f8f8',
    padding: 15,
    borderRadius: 8,
    fontSize: 16,
    color: '#330000',
    borderWidth: 1,
    borderColor: '#73605B',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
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
  },
  listContainer: {
    paddingHorizontal: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    backgroundColor: '#f8f8f8',
    borderTopWidth: 1,
    borderTopColor: '#D09683',
  },
  addButton: {
    backgroundColor: '#330000',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  requestsButton: {
    backgroundColor: '#73605B',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 8,
  },
  requestsButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  shortlistButton: {
    backgroundColor: '#D09683',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 8,
  },
  shortlistButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  mapButton: {
    backgroundColor: '#330000',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 8,
  },
  mapButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
});


export default PropertyListScreen;