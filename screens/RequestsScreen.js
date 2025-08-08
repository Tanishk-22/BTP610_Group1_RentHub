import { useEffect, useState, useContext } from 'react';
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
import { db } from '../config/FirebaseConfig';
import { collection, getDocs, query, where, doc, updateDoc, getDoc } from 'firebase/firestore';
import { AuthContext } from '../context/AuthContext';

const RequestsScreen = ({ navigation }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);


  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const requestsQuery = query(
        collection(db, 'requests'),
        where('landlordId', '==', user.uid)
      );
      const snapshot = await getDocs(requestsQuery);
      
      const requestsData = [];
      for (const requestDoc of snapshot.docs) {
        const requestData = { id: requestDoc.id, ...requestDoc.data() };
        
        try {
          const tenantDoc = await getDoc(doc(db, 'users', requestData.tenantId));
          if (tenantDoc.exists()) {
            requestData.tenantDetails = tenantDoc.data();
          }
        } catch (error) {
          console.error('Error fetching tenant details:', error);
        }

        try {
          const propertyDoc = await getDoc(doc(db, 'properties', requestData.propertyId));
          if (propertyDoc.exists()) {
            requestData.propertyDetails = propertyDoc.data();
          }
        } catch (error) {
          console.error('Error fetching property details:', error);
        }

        requestsData.push(requestData);
      }

      requestsData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setRequests(requestsData);
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch requests');
      console.error('Error fetching requests:', error);
    }
    setLoading(false);
  };

  const handleRequestAction = async (requestId, action) => {
    const actionText = action === 'approved' ? 'approve' : 'deny';
    Alert.alert(
      `${actionText.charAt(0).toUpperCase() + actionText.slice(1)} Request`,
      `Are you sure you want to ${actionText} this request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: actionText.charAt(0).toUpperCase() + actionText.slice(1),
          onPress: async () => {
            try {
              await updateDoc(doc(db, 'requests', requestId), {
                status: action,
                updatedAt: new Date().toISOString(),
              });
              
              setRequests(prev => 
                prev.map(req => 
                  req.id === requestId ? { ...req, status: action } : req
                )
              );
              
              Alert.alert('Success', `Request ${action} successfully!`);
            } catch (error) {
              Alert.alert('Error', `Failed to ${actionText} request`);
              console.error(`Error ${actionText}ing request:`, error);
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return '#4CAF50';
      case 'denied':
        return '#ff5252';
      default:
        return '#FF9800';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'approved':
        return 'Approved';
      case 'denied':
        return 'Denied';
      default:
        return 'Pending';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderRequestItem = ({ item }) => (
    <View style={styles.requestCard}>
      <View style={styles.requestHeader}>
        <Text style={styles.propertyTitle} numberOfLines={1}>
          {item.propertyTitle || 'Unknown Property'}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>
      
      <Text style={styles.tenantName}>
        From: {item.tenantDetails?.fullName || 'Unknown Tenant'}
      </Text>
      
      {item.tenantDetails?.email && (
        <Text style={styles.tenantContact}>
          Email: {item.tenantDetails.email}
        </Text>
      )}
      
      {item.tenantDetails?.phone && (
        <Text style={styles.tenantContact}>
          Phone: {item.tenantDetails.phone}
        </Text>
      )}
      
      <Text style={styles.requestDate}>
        Requested on: {formatDate(item.createdAt)}
      </Text>
      
      {item.status === 'pending' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.approveButton]}
            onPress={() => handleRequestAction(item.id, 'approved')}
          >
            <Text style={styles.actionButtonText}>Approve</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.denyButton]}
            onPress={() => handleRequestAction(item.id, 'denied')}
          >
            <Text style={styles.actionButtonText}>Deny</Text>
          </TouchableOpacity>
        </View>
      )}
      
      <TouchableOpacity
        style={styles.viewPropertyButton}
        onPress={() => navigation.navigate('PropertyDetail', { 
          property: { id: item.propertyId, ...item.propertyDetails }, 
          userRole: 'landlord' 
        })}
      >
        <Text style={styles.viewPropertyText}>View Property</Text>
      </TouchableOpacity>
    </View>
  );



  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#330000" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rental Requests</Text>
        <View style={{ width: 50 }} />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading requests...</Text>
        </View>
      ) : requests.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>
            No rental requests yet.{'\n'}
            Requests will appear here when tenants are interested in your properties.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.countContainer}>
            <Text style={styles.countText}>
              {requests.length} {requests.length === 1 ? 'request' : 'requests'}
            </Text>
          </View>
          
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            renderItem={renderRequestItem}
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
      paddingHorizontal: 20,
      paddingVertical: 10,
    },
    requestCard: {
      backgroundColor: '#fff',
      borderRadius: 12,
      padding: 20,
      marginBottom: 15,
      borderWidth: 1,
      borderColor: '#D09683',
      elevation: 2,
      shadowColor: '#330000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.15,
      shadowRadius: 2,
    },
    requestHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 15,
    },
    propertyTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#330000',
      flex: 1,
      marginRight: 10,
    },
    statusBadge: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 15,
    },
    statusText: {
      color: '#fff',
      fontSize: 12,
      fontWeight: 'bold',
    },
    tenantName: {
      fontSize: 16,
      fontWeight: '600',
      color: '#330000',
      marginBottom: 8,
    },
    tenantContact: {
      fontSize: 14,
      color: '#73605B',
      marginBottom: 5,
    },
    requestDate: {
      fontSize: 12,
      color: '#73605B',
      marginTop: 10,
      marginBottom: 15,
    },
    actionButtons: {
      flexDirection: 'row',
      marginBottom: 15,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 8,
      alignItems: 'center',
      marginHorizontal: 5,
    },
    approveButton: {
      backgroundColor: '#D09683',
    },
    denyButton: {
      backgroundColor: '#73605B',
    },
    actionButtonText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: 'bold',
    },
    viewPropertyButton: {
      borderWidth: 1,
      borderColor: '#330000',
      paddingVertical: 10,
      borderRadius: 8,
      alignItems: 'center',
    },
    viewPropertyText: {
      color: '#330000',
      fontSize: 14,
      fontWeight: '600',
    },
  });

export default RequestsScreen;