import { useContext } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthProvider, AuthContext } from './context/AuthContext';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import PropertyListScreen from './screens/PropertyListScreen';
import PropertyDetailScreen from './screens/PropertyDetailScreen';
import AddPropertyScreen from './screens/AddPropertyScreen';
import EditPropertyScreen from './screens/EditPropertyScreen';
import ShortlistScreen from './screens/ShortlistScreen';
import RequestsScreen from './screens/RequestsScreen';
import MapScreen from './screens/MapScreen';
import { View, Text, StyleSheet } from 'react-native';

const Stack = createNativeStackNavigator();

function AppNavigator() {
  const { user, userRole, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="PropertyList" component={PropertyListScreen} />
            <Stack.Screen name="PropertyDetail" component={PropertyDetailScreen} />
            {userRole === 'landlord' && (
              <>
                <Stack.Screen name="AddProperty" component={AddPropertyScreen} />
                <Stack.Screen name="EditProperty" component={EditPropertyScreen} />
                <Stack.Screen name="Requests" component={RequestsScreen} />
                <Stack.Screen name="Map" component={MapScreen} />
              </>
            )}
            {userRole === 'tenant' && (
              <>
                <Stack.Screen name="Shortlist" component={ShortlistScreen} />
                <Stack.Screen name="Map" component={MapScreen} />
              </>
            )}
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
});
