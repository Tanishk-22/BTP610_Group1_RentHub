import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { doc, updateDoc, collection, addDoc, query, where, getDocs, deleteDoc, getDoc } from 'firebase/firestore';
import { useFocusEffect } from '@react-navigation/native'; // reference from: https://reactnavigation.org/docs/use-focus-effect/
import { db } from '../config/FirebaseConfig';
import { AuthContext } from '../context/AuthContext';



const PropertyDetailScreen = ({ route, navigation }) => {
  const { property: initialProperty, userRole } = route.params;
  const [property, setProperty] = useState(initialProperty);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isShortlisted, setIsShortlisted] = useState(false);
  const [requestStatus, setRequestStatus] = useState(null);
  const [requestId, setRequestId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const { user } = useContext(AuthContext);


  useEffect(() => {
    if (userRole === 'tenant') {
      checkShortlistStatus();
      checkRequestStatus();
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (userRole === 'tenant') {
        checkRequestStatus();
      }
      if (userRole === 'landlord') {
        fetchUpdatedProperty();
      }
    }, [userRole])
  );

  const fetchUpdatedProperty = async () => {
    try {
      const propertyDoc = await getDoc(doc(db, 'properties', property.id));
      if (propertyDoc.exists()) {
        const updatedPropertyData = { id: propertyDoc.id, ...propertyDoc.data() };
        setProperty(updatedPropertyData);
      }
    } catch (error) {
      console.error('Error fetching updated property:', error);
    }
  };

  const checkShortlistStatus = async () => {
    try {
      const q = query(
        collection(db, 'shortlist'),
        where('userId', '==', user.uid),
        where('propertyId', '==', property.id)
      );
      const snapshot = await getDocs(q);
      setIsShortlisted(!snapshot.empty);
    } catch (error) {
      console.error('Error checking shortlist status:', error);
    }
  };

  const checkRequestStatus = async () => {
    try {
      const q = query(
        collection(db, 'requests'),
        where('tenantId', '==', user.uid),
        where('propertyId', '==', property.id)
      );
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const requestDoc = snapshot.docs[0];
        const requestData = requestDoc.data();
        setRequestStatus(requestData.status);
        setRequestId(requestDoc.id);
      } else {
        setRequestStatus(null);
        setRequestId(null);
      }
    } catch (error) {
      console.error('Error checking request status:', error);
    }
  };

  const toggleShortlist = async () => {
    setLoading(true);
    try {
      if (isShortlisted) {
        const q = query(
          collection(db, 'shortlist'),
          where('userId', '==', user.uid),
          where('propertyId', '==', property.id)
        );
        const snapshot = await getDocs(q);
        snapshot.forEach(async (document) => {
          await deleteDoc(doc(db, 'shortlist', document.id));
        });
        setIsShortlisted(false);
        Alert.alert('Success', 'Property removed from shortlist');
      } else {
        await addDoc(collection(db, 'shortlist'), {
          userId: user.uid,
          propertyId: property.id,
          propertyTitle: property.title,
          createdAt: new Date().toISOString(),
        });
        setIsShortlisted(true);
        Alert.alert('Success', 'Property added to shortlist');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update shortlist');
      console.error('Error updating shortlist:', error);
    }
    setLoading(false);
  };

  const sendRequest = async () => {
    Alert.alert(
      'Send Request',
      `Are you sure you want to send a rental request for "${property.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Request',
          onPress: async () => {
            setLoading(true);
            try {
              const docRef = await addDoc(collection(db, 'requests'), {
                tenantId: user.uid,
                landlordId: property.landlordId,
                propertyId: property.id,
                propertyTitle: property.title,
                status: 'pending',
                createdAt: new Date().toISOString(),
              });
              setRequestStatus('pending');
              setRequestId(docRef.id);
              Alert.alert('Success', 'Request sent successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to send request');
              console.error('Error sending request:', error);
            }
            setLoading(false);
          },
        },
      ]
    );
  };

  const sendNewRequest = async () => {
    Alert.alert(
      'Send New Request',
      `Are you sure you want to send a new rental request for "${property.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send Request',
          onPress: async () => {
            setLoading(true);
            try {
              if (requestId) {
                await deleteDoc(doc(db, 'requests', requestId));
              }
              
              const docRef = await addDoc(collection(db, 'requests'), {
                tenantId: user.uid,
                landlordId: property.landlordId,
                propertyId: property.id,
                propertyTitle: property.title,
                status: 'pending',
                createdAt: new Date().toISOString(),
              });
              
              setRequestStatus('pending');
              setRequestId(docRef.id);
              Alert.alert('Success', 'New request sent successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to send request');
              console.error('Error sending request:', error);
            }
            setLoading(false);
          },
        },
      ]
    );
  };

  const togglePropertyListing = async () => {
    const action = property.isListed ? 'delist' : 'list';
    Alert.alert(
      `${action.charAt(0).toUpperCase() + action.slice(1)} Property`,
      `Are you sure you want to ${action} this property?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action.charAt(0).toUpperCase() + action.slice(1),
          onPress: async () => {
            setLoading(true);
            try {
              await updateDoc(doc(db, 'properties', property.id), {
                isListed: !property.isListed,
                updatedAt: new Date().toISOString(),
              });
              setProperty(prevProperty => ({
                ...prevProperty,
                isListed: !prevProperty.isListed
              }));
              Alert.alert('Success', `Property ${action}ed successfully!`);
            } catch (error) {
              Alert.alert('Error', `Failed to ${action} property`);
              console.error(`Error ${action}ing property:`, error);
            }
            setLoading(false);
          },
        },
      ]
    );
  };

  const formatPrice = (price) => {
    return `$${price?.toLocaleString()}/month`;
  };

  const images = property.images?.length > 0 ? property.images : ['https://via.placeholder.com/400x300?text=No+Image'];



  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#330000" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Property Details</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Gallery */}
        <View 
          style={styles.imageContainer}
          onLayout={(event) => {
            const { width } = event.nativeEvent.layout;
            setContainerWidth(width);
          }}
        >
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              if (containerWidth > 0) {
                const index = Math.round(event.nativeEvent.contentOffset.x / containerWidth);
                setCurrentImageIndex(index);
              }
            }}
          >
            {images.map((image, index) => (
              <Image key={index} source={{ uri: image }} style={[styles.image, { width: containerWidth }]} />
            ))}
          </ScrollView>
          
          {images.length > 1 && (
            <View style={styles.imageIndicator}>
              <Text style={styles.imageCount}>
                {currentImageIndex + 1} / {images.length}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Property Info */}
          <View style={styles.titleSection}>
            <Text style={styles.title}>{property.title}</Text>
            <Text style={styles.price}>{formatPrice(property.rent)}</Text>
          </View>

          <Text style={styles.address}>
            {property.address}, {property.city}
          </Text>

          {/* Property Specs */}
          <View style={styles.specsContainer}>
            <View style={styles.specItem}>
              <Text style={styles.specNumber}>{property.bedrooms || 0}</Text>
              <Text style={styles.specLabel}>Bedrooms</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specNumber}>{property.bathrooms || 0}</Text>
              <Text style={styles.specLabel}>Bathrooms</Text>
            </View>
            {property.area && (
              <View style={styles.specItem}>
                <Text style={styles.specNumber}>{property.area}</Text>
                <Text style={styles.specLabel}>Sq Ft</Text>
              </View>
            )}
            <View style={styles.specItem}>
              <Text style={styles.specNumber}>{property.propertyType || 'N/A'}</Text>
              <Text style={styles.specLabel}>Type</Text>
            </View>
          </View>

          {/* Description */}
          {property.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{property.description}</Text>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.actionContainer}>
            {/* View on Map Button */}
            <TouchableOpacity
              style={[styles.actionButton, styles.mapButton]}
              onPress={() => navigation.navigate('Map', { property: property })}
            >
              <Text style={styles.actionButtonText}>📍 View on Map</Text>
            </TouchableOpacity>

            {userRole === 'tenant' && property.isListed && (
              <>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.shortlistButton,
                    isShortlisted && styles.shortlistButtonActive,
                    loading && styles.buttonDisabled
                  ]}
                  onPress={toggleShortlist}
                  disabled={loading}
                >
                  <Text style={[
                    styles.actionButtonText,
                    isShortlisted ? styles.shortlistButtonTextActive : { color: '#330000' }
                  ]}>
                    {isShortlisted ? 'Remove from Shortlist' : 'Add to Shortlist'}
                  </Text>
                </TouchableOpacity>

                {/* Request Button with Status */}
                {requestStatus === null && (
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      styles.requestButton,
                      loading && styles.buttonDisabled
                    ]}
                    onPress={sendRequest}
                    disabled={loading}
                  >
                    <Text style={styles.actionButtonText}>Send Request</Text>
                  </TouchableOpacity>
                )}

                {requestStatus === 'pending' && (
                  <TouchableOpacity
                    style={[styles.actionButton, styles.pendingButton]}
                    disabled={true}
                  >
                    <Text style={styles.actionButtonText}>Request Pending</Text>
                  </TouchableOpacity>
                )}

                {requestStatus === 'approved' && (
                  <View style={styles.statusContainer}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.approvedButton]}
                      disabled={true}
                    >
                      <Text style={styles.actionButtonText}>Request Approved! 🎉</Text>
                    </TouchableOpacity>
                    <Text style={styles.statusMessage}>
                      Congratulations! Your request has been approved. The landlord should contact you soon.
                    </Text>
                  </View>
                )}

                {requestStatus === 'denied' && (
                  <View style={styles.statusContainer}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deniedButton]}
                      disabled={true}
                    >
                      <Text style={styles.actionButtonText}>Request Denied</Text>
                    </TouchableOpacity>
                    <Text style={styles.statusMessage}>
                      Your request was not approved this time. You can send a new request if you'd like.
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        styles.requestButton,
                        loading && styles.buttonDisabled
                      ]}
                      onPress={sendNewRequest}
                      disabled={loading}
                    >
                      <Text style={styles.actionButtonText}>Send New Request</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}

            {userRole === 'landlord' && (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.editButton]}
                  onPress={() => navigation.navigate('EditProperty', { property })}
                >
                  <Text style={styles.actionButtonText}>Edit Property</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    property.isListed ? styles.delistButton : styles.listButton,
                    loading && styles.buttonDisabled
                  ]}
                  onPress={togglePropertyListing}
                  disabled={loading}
                >
                  <Text style={styles.actionButtonText}>
                    {property.isListed ? 'Delist Property' : 'List Property'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
    container: {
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
      fontSize: 20,
      fontWeight: 'bold',
      color: '#fff',
    },
    imageContainer: {
      position: 'relative',
    },
    image: {
      height: 250,
      backgroundColor: '#f8f8f8',
    },
    imageIndicator: {
      position: 'absolute',
      bottom: 15,
      right: 15,
      backgroundColor: 'rgba(51, 0, 0, 0.8)',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 15,
    },
    imageCount: {
      color: '#fff',
      fontSize: 12,
      fontWeight: 'bold',
    },
    content: {
      padding: 20,
    },
    titleSection: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 10,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#330000',
      flex: 1,
      marginRight: 15,
    },
    price: {
      fontSize: 20,
      fontWeight: 'bold',
      color: '#D09683',
    },
    address: {
      fontSize: 16,
      color: '#73605B',
      marginBottom: 25,
    },
    specsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      backgroundColor: '#f8f8f8',
      padding: 20,
      borderRadius: 12,
      marginBottom: 25,
      borderWidth: 1,
      borderColor: '#D09683',
    },
    specItem: {
      alignItems: 'center',
    },
    specNumber: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#330000',
      marginBottom: 5,
    },
    specLabel: {
      fontSize: 12,
      color: '#73605B',
      textTransform: 'uppercase',
    },
    section: {
      marginBottom: 25,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#330000',
      marginBottom: 10,
    },
    description: {
      fontSize: 16,
      lineHeight: 24,
      color: '#73605B',
    },
    actionContainer: {
      marginTop: 20,
    },
    actionButton: {
      padding: 15,
      borderRadius: 8,
      alignItems: 'center',
      marginBottom: 15,
    },
    shortlistButton: {
      backgroundColor: '#f8f8f8',
      borderWidth: 2,
      borderColor: '#D09683',
      color: '#330000',
    },
    shortlistButtonActive: {
      backgroundColor: '#D09683',
    },
    shortlistButtonTextActive: {
      color: '#fff',
    },
    requestButton: {
      backgroundColor: '#330000',
    },
    pendingButton: {
      backgroundColor: '#73605B',
    },
    approvedButton: {
      backgroundColor: '#D09683',
    },
    deniedButton: {
      backgroundColor: '#73605B',
    },
    editButton: {
      backgroundColor: '#330000',
    },
    listButton: {
      backgroundColor: '#330000',
    },
    delistButton: {
      backgroundColor: '#73605B',
    },
    mapButton: {
      backgroundColor: '#D09683',
    },
    actionButtonText: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#fff',
    },
    statusContainer: {
      marginTop: 10,
    },
    statusMessage: {
      fontSize: 14,
      color: '#73605B',
      textAlign: 'center',
      marginTop: 10,
      marginBottom: 15,
      lineHeight: 20,
      paddingHorizontal: 10,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
  });

export default PropertyDetailScreen;