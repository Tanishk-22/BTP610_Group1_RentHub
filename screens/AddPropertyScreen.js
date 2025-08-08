import { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../config/FirebaseConfig';
import { AuthContext } from '../context/AuthContext';

const AddPropertyScreen = ({ navigation }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [rent, setRent] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [area, setArea] = useState('');
  const [propertyType, setPropertyType] = useState('Apartment');
  const [images, setImages] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useContext(AuthContext);


  const propertyTypes = [
    { value: 'Apartment', label: 'Apartment' },
    { value: 'House', label: 'House' },
    { value: 'Condo', label: 'Condo' },
    { value: 'Townhouse', label: 'Townhouse' },
  ];

  const validateForm = () => {
    if (!title.trim()) {
      Alert.alert('Validation Error', 'Property title is required.');
      return false;
    }
    if (!address.trim()) {
      Alert.alert('Validation Error', 'Address is required.');
      return false;
    }
    if (!city.trim()) {
      Alert.alert('Validation Error', 'City is required.');
      return false;
    }
    if (!rent || isNaN(rent) || parseFloat(rent) <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid rent amount.');
      return false;
    }
    if (!bedrooms || isNaN(bedrooms) || parseInt(bedrooms) < 0) {
      Alert.alert('Validation Error', 'Please enter a valid number of bedrooms.');
      return false;
    }
    if (!bathrooms || isNaN(bathrooms) || parseFloat(bathrooms) <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid number of bathrooms.');
      return false;
    }
    return true;
  };

  const handleAddProperty = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const imageUrls = images.trim() ? images.split(',').map(url => url.trim()).filter(url => url) : [];
      
      const propertyData = {
        title: title.trim(),
        description: description.trim(),
        address: address.trim(),
        city: city.trim(),
        rent: parseFloat(rent),
        bedrooms: parseInt(bedrooms),
        bathrooms: parseFloat(bathrooms),
        area: area ? parseFloat(area) : null,
        propertyType,
        images: imageUrls,
        landlordId: user.uid,
        isListed: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await addDoc(collection(db, 'properties'), propertyData);
      
      Alert.alert(
        'Success',
        'Property added successfully!',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to add property. Please try again.');
      console.error('Error adding property:', error);
    }
    setLoading(false);
  };



  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#330000" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Property</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={true}
        contentContainerStyle={styles.scrollContent}
      >
        <TextInput
          style={styles.input}
          placeholder="Property Title *"
          placeholderTextColor="#666"
          value={title}
          onChangeText={setTitle}
        />

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Description"
          placeholderTextColor="#666"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        <TextInput
          style={styles.input}
          placeholder="Address *"
          placeholderTextColor="#666"
          value={address}
          onChangeText={setAddress}
        />

        <TextInput
          style={styles.input}
          placeholder="City *"
          placeholderTextColor="#666"
          value={city}
          onChangeText={setCity}
        />

        <TextInput
          style={styles.input}
          placeholder="Monthly Rent ($) *"
          placeholderTextColor="#666"
          value={rent}
          onChangeText={setRent}
          keyboardType="numeric"
        />

        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.halfInput]}
            placeholder="Bedrooms *"
            placeholderTextColor="#666"
            value={bedrooms}
            onChangeText={setBedrooms}
            keyboardType="numeric"
          />

          <TextInput
            style={[styles.input, styles.halfInput]}
            placeholder="Bathrooms *"
            placeholderTextColor="#666"
            value={bathrooms}
            onChangeText={setBathrooms}
            keyboardType="numeric"
          />
        </View>

        <TextInput
          style={styles.input}
          placeholder="Area (sq ft)"
          placeholderTextColor="#666"
          value={area}
          onChangeText={setArea}
          keyboardType="numeric"
        />

        <Text style={styles.sectionTitle}>Property Type</Text>
        <View style={styles.typeContainer}>
          {propertyTypes.map((type) => (
            <TouchableOpacity
              key={type.value}
              style={[
                styles.typeButton,
                propertyType === type.value && styles.typeButtonActive
              ]}
              onPress={() => setPropertyType(type.value)}
            >
              <Text style={[
                styles.typeText,
                propertyType === type.value && styles.typeTextActive
              ]}>
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Image URLs (comma separated)"
          placeholderTextColor="#666"
          value={images}
          onChangeText={setImages}
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleAddProperty}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Adding Property...' : 'Add Property'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    paddingBottom: 100,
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
    content: {
      flex: 1,
      paddingHorizontal: 20,
      paddingVertical: 20,
    },
    input: {
      backgroundColor: '#f8f8f8',
      padding: 15,
      marginVertical: 8,
      borderRadius: 8,
      fontSize: 16,
      color: '#330000',
      borderWidth: 1,
      borderColor: '#73605B',
    },
    textArea: {
      height: 100,
      textAlignVertical: 'top',
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    halfInput: {
      flex: 0.48,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      marginTop: 20,
      marginBottom: 15,
      color: '#330000',
    },
    typeContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginBottom: 20,
    },
    typeButton: {
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: '#73605B',
      marginRight: 10,
      marginBottom: 10,
      backgroundColor: '#f8f8f8',
    },
    typeButtonActive: {
      backgroundColor: '#330000',
      borderColor: '#330000',
    },
    typeText: {
      color: '#73605B',
    },
    typeTextActive: {
      color: '#fff',
      fontWeight: 'bold',
    },
    submitButton: {
      backgroundColor: '#330000',
      padding: 18,
      borderRadius: 8,
      alignItems: 'center',
      marginTop: 20,
      marginBottom: 40,
    },
    submitButtonDisabled: {
      opacity: 0.6,
    },
    submitButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: 'bold',
    },
  });

export default AddPropertyScreen;