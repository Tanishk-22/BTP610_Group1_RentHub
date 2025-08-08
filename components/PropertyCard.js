import { 
  View, 
  Text, 
  Image, 
  StyleSheet, 
  TouchableOpacity 
} from 'react-native';

const PropertyCard = ({ property, userRole, onPress }) => {

  const formatPrice = (price) => {
    return `$${price?.toLocaleString()}/month`;
  };

  const getStatusColor = (isListed) => {
    return isListed ? '#4CAF50' : '#ff5252';
  };

  const getStatusText = (isListed) => {
    return isListed ? 'Listed' : 'Unlisted';
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.imageWrapper}>
        <Image 
          source={{ 
            uri: property.images?.[0] || 'https://via.placeholder.com/300x200?text=No+Image' 
          }} 
          style={styles.image} 
        />
        {userRole === 'landlord' && (
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(property.isListed) }]}>
            <Text style={styles.statusText}>{getStatusText(property.isListed)}</Text>
          </View>
        )}
        <View style={styles.overlay}>
          <Text style={styles.title} numberOfLines={1}>
            {property.title || 'Untitled Property'}
          </Text>
          <Text style={styles.price}>
            {formatPrice(property.rent)}
          </Text>
        </View>
      </View>
      
      <View style={styles.details}>
        <Text style={styles.address} numberOfLines={2}>
          {property.address}, {property.city}
        </Text>
        <View style={styles.specs}>
          <Text style={styles.specText}>
            {property.bedrooms || 0} bed • {property.bathrooms || 0} bath
          </Text>
          {property.area && (
            <Text style={styles.specText}>
              • {property.area} sq ft
            </Text>
          )}
        </View>
        {property.description && (
          <Text style={styles.description} numberOfLines={2}>
            {property.description}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    margin: 10,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#330000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#D09683',
  },
  imageWrapper: {
    position: 'relative',
    height: 200,
  },
  image: {
    height: '100%',
    width: '100%',
    backgroundColor: '#f8f8f8',
  },
  statusBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'rgba(51, 0, 0, 0.8)',
    padding: 15,
  },

  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  price: {
    fontSize: 16,
    fontWeight: '600',
    color: '#D09683',
  },
  details: {
    padding: 15,
    backgroundColor: '#fff',
  },
  address: {
    fontSize: 14,
    color: '#73605B',
    marginBottom: 8,
    lineHeight: 20,
  },

  specs: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  specText: {
    fontSize: 12,
    color: '#73605B',
  },

  description: {
    fontSize: 13,
    color: '#73605B',
    lineHeight: 18,
  },

});

export default PropertyCard;