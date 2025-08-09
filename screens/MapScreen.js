import { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Alert
} from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import * as Location from 'expo-location';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../config/FirebaseConfig';
import { AuthContext } from '../context/AuthContext';
import { GEOAPIFY_API_KEY, GEOCODING_API_URL } from '../config/MapConfig';

const MapScreen = ({ navigation, route }) => {
  const [properties, setProperties] = useState([]);
  const [mapProperties, setMapProperties] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const { user, userRole } = useContext(AuthContext);

  const { property: focusedProperty } = route.params || {};

  useEffect(() => {
    initializeMap();
  }, []);

  const initializeMap = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location access is required to show nearby properties.');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setUserLocation(location.coords);

      await fetchProperties();
    } catch (error) {
      console.error('Error initializing map:', error);
      Alert.alert('Error', 'Failed to initialize map');
    }
  };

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

      await convertAddressesToCoordinates(data);
    } catch (error) {
      console.error('Error fetching properties:', error);
      Alert.alert('Error', 'Failed to fetch properties');
    }
  };

  const convertAddressesToCoordinates = async (propertiesList) => {
    const mapPropertiesWithCoords = [];

    for (const property of propertiesList) {
      try {
        const fullAddress = `${property.address}, ${property.city}`;
        const coordinates = await geocodeAddress(fullAddress);
        
        if (coordinates) {
          mapPropertiesWithCoords.push({
            ...property,
            coordinate: coordinates
          });
        }
      } catch (error) {
        console.error(`Error geocoding address for property ${property.id}:`, error);
      }
    }

    setMapProperties(mapPropertiesWithCoords);
    setLoading(false);
  };

  const geocodeAddress = async (address) => {
    try {
      const url = `${GEOCODING_API_URL}?text=${encodeURIComponent(address)}&apiKey=${GEOAPIFY_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        return {
          latitude: feature.geometry.coordinates[1],
          longitude: feature.geometry.coordinates[0]
        };
      }
      return null;
    } catch (error) {
      console.error('Error geocoding address:', error);
      return null;
    }
  };

  const handleMarkerPress = (property) => {
    setSelectedProperty(property);
  };

  const handleCalloutPress = (property) => {
    navigation.navigate('PropertyDetail', { 
      property: property, 
      userRole: userRole 
    });
  };

  const getInitialRegion = () => {
    if (focusedProperty && selectedProperty) {
      return {
        latitude: selectedProperty.coordinate.latitude,
        longitude: selectedProperty.coordinate.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
    }

    if (userLocation) {
      return {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }

    return {
      latitude: 43.6532,
      longitude: -79.3832,
      latitudeDelta: 0.1,
      longitudeDelta: 0.1,
    };
  };

  const formatPrice = (price) => {
    return `$${price?.toLocaleString()}/month`;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#330000" />
        <ActivityIndicator size="large" color="#D09683" />
        <Text style={styles.loadingText}>Loading map and properties...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#330000" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Property Map</Text>
        <View style={{ width: 50 }} />
      </View>

      <MapView
        style={styles.map}
        initialRegion={getInitialRegion()}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {mapProperties.map((property) => (
          <Marker
            key={property.id}
            coordinate={property.coordinate}
            onPress={() => handleMarkerPress(property)}
            pinColor={property.id === selectedProperty?.id ? '#D09683' : '#330000'}
          >
            <Callout onPress={() => handleCalloutPress(property)}>
              <View style={styles.calloutContainer}>
                <Text style={styles.calloutTitle}>{property.title}</Text>
                <Text style={styles.calloutPrice}>{formatPrice(property.rent)}</Text>
                <Text style={styles.calloutAddress}>
                  {property.address}, {property.city}
                </Text>
                <Text style={styles.calloutSpecs}>
                  {property.bedrooms} bed • {property.bathrooms} bath
                  {property.area && ` • ${property.area} sq ft`}
                </Text>
                <Text style={styles.calloutTap}>Tap to view details</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {selectedProperty && (
        <View style={styles.selectedPropertyCard}>
          <Text style={styles.selectedPropertyTitle}>{selectedProperty.title}</Text>
          <Text style={styles.selectedPropertyPrice}>{formatPrice(selectedProperty.rent)}</Text>
          <Text style={styles.selectedPropertyAddress}>
            {selectedProperty.address}, {selectedProperty.city}
          </Text>
          <TouchableOpacity
            style={styles.viewDetailsButton}
            onPress={() => handleCalloutPress(selectedProperty)}
          >
            <Text style={styles.viewDetailsButtonText}>View Details</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#73605B',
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  map: {
    flex: 1,
  },
  calloutContainer: {
    width: 200,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  calloutTitle: {
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 5,
    color: '#330000',
  },
  calloutPrice: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#D09683',
    marginBottom: 5,
  },
  calloutAddress: {
    fontSize: 11,
    color: '#73605B',
    marginBottom: 5,
  },
  calloutSpecs: {
    fontSize: 10,
    color: '#73605B',
    marginBottom: 5,
  },
  calloutTap: {
    fontSize: 10,
    color: '#D09683',
    fontStyle: 'italic',
  },
  selectedPropertyCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#D09683',
  },
  selectedPropertyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#330000',
    marginBottom: 5,
  },
  selectedPropertyPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#D09683',
    marginBottom: 5,
  },
  selectedPropertyAddress: {
    fontSize: 12,
    color: '#73605B',
    marginBottom: 10,
  },
  viewDetailsButton: {
    backgroundColor: '#330000',
    padding: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  viewDetailsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default MapScreen;
