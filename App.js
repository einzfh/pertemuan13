import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, Image, TouchableOpacity, Alert, Linking, ScrollView 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  const [image, setImage] = useState(null);
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState('Lokasi belum dilacak');
  const [isLoading, setIsLoading] = useState(false);

  // LEVEL 2: Muat data dari AsyncStorage saat app pertama kali dibuka
  useEffect(() => {
    loadSavedData();
  }, []);

  const loadSavedData = async () => {
    try {
      const savedImage = await AsyncStorage.getItem('@checkin_image');
      const savedLocation = await AsyncStorage.getItem('@checkin_location');
      const savedAddress = await AsyncStorage.getItem('@checkin_address');
      
      if (savedImage) setImage(savedImage);
      if (savedLocation) setLocation(JSON.parse(savedLocation));
      if (savedAddress) setAddress(savedAddress);
    } catch (error) {
      console.log('Gagal memuat data:', error);
    }
  };

  // LEVEL 2: Handle Izin Ditolak -> Buka Pengaturan via Linking
  const showSettingsAlert = (fitur) => {
    Alert.alert(
      "Izin Ditolak",
      `Aplikasi membutuhkan akses ${fitur} untuk berfungsi. Buka pengaturan untuk memberikan izin?`,
      [
        { text: "Batal", style: "cancel" },
        { text: "Buka Pengaturan", onPress: () => Linking.openSettings() }
      ]
    );
  };

  // LEVEL 2: Opsi Pilih Kamera atau Galeri
  const handleImageSelection = () => {
    Alert.alert(
      "Pilih Sumber Foto",
      "Darimana kamu ingin mengambil foto Check-in?",
      [
        { text: "Buka Kamera", onPress: openCamera },
        { text: "Pilih dari Galeri", onPress: openGallery },
        { text: "Batal", style: "cancel" }
      ]
    );
  };

  // LEVEL 1: Flow Akses Kamera
  const openCamera = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    
    if (permissionResult.granted === false) {
      showSettingsAlert('Kamera');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setImage(uri);
      await AsyncStorage.setItem('@checkin_image', uri); // LEVEL 2: Simpan foto
    }
  };

  // LEVEL 1: Flow Akses Galeri
  const openGallery = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      showSettingsAlert('Galeri');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setImage(uri);
      await AsyncStorage.setItem('@checkin_image', uri); // LEVEL 2: Simpan foto
    }
  };

  // LEVEL 1: Flow GPS & LEVEL 3: Reverse Geocoding
  const getLocation = async () => {
    setIsLoading(true);
    const permissionResult = await Location.requestForegroundPermissionsAsync();
    
    if (permissionResult.granted === false) {
      setIsLoading(false);
      showSettingsAlert('Lokasi (GPS)');
      return;
    }

    try {
      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation.coords);
      await AsyncStorage.setItem('@checkin_location', JSON.stringify(currentLocation.coords));

      // LEVEL 3 BONUS: Reverse Geocoding (Ubah lat/long jadi alamat)
      const geocode = await Location.reverseGeocodeAsync({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      if (geocode.length > 0) {
        const place = `${geocode[0].street || ''} ${geocode[0].city || ''}, ${geocode[0].region || ''}`;
        setAddress(place);
        await AsyncStorage.setItem('@checkin_address', place);
      }
    } catch (error) {
      Alert.alert("Error", "Gagal mendapatkan lokasi. Pastikan GPS HP menyala.");
    } finally {
      setIsLoading(false);
    }
  };

  // LEVEL 2: Buka koordinat di Google Maps
  const openMaps = () => {
    if (location) {
      const url = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
      Linking.openURL(url);
    }
  };

  // LEVEL 3: Hapus Data
  const clearData = async () => {
    setImage(null);
    setLocation(null);
    setAddress('Lokasi belum dilacak');
    await AsyncStorage.clear();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>📍 Live Check-in App</Text>

      <View style={styles.card}>
        {/* Gambar */}
        <TouchableOpacity style={styles.imageContainer} onPress={handleImageSelection}>
          {image ? (
            <Image source={{ uri: image }} style={styles.image} />
          ) : (
            <Text style={styles.placeholderText}>Tap untuk tambah Foto</Text>
          )}
        </TouchableOpacity>

        {/* Data Lokasi */}
        <View style={styles.infoContainer}>
          <Text style={styles.label}>Koordinat Anda:</Text>
          {location ? (
            <Text style={styles.dataText}>
              {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
            </Text>
          ) : (
            <Text style={styles.dataText}>Belum ada data GPS</Text>
          )}

          <Text style={[styles.label, { marginTop: 10 }]}>Alamat:</Text>
          <Text style={styles.dataText}>{address}</Text>
        </View>

        {/* Tombol Aksi */}
        <View style={styles.actionContainer}>
          <TouchableOpacity 
            style={[styles.btn, styles.btnLocation]} 
            onPress={getLocation} 
            disabled={isLoading}
          >
            <Text style={styles.btnText}>{isLoading ? 'Melacak...' : 'Lacak Lokasi Saat Ini'}</Text>
          </TouchableOpacity>

          {location && (
            <TouchableOpacity style={[styles.btn, styles.btnMap]} onPress={openMaps}>
              <Text style={styles.btnText}>Buka di Google Maps 🗺️</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity style={[styles.btn, styles.btnReset]} onPress={clearData}>
            <Text style={styles.btnText}>Reset Data 🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

// Styling UI supaya terlihat profesional
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    paddingVertical: 50,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    width: '85%',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5, // untuk shadow di Android
  },
  imageContainer: {
    width: '100%',
    height: 250,
    backgroundColor: '#E5E7EB',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '500',
  },
  infoContainer: {
    backgroundColor: '#F9FAFB',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    color: '#6B7280',
    textTransform: 'uppercase',
    fontWeight: 'bold',
  },
  dataText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '600',
    marginTop: 4,
  },
  actionContainer: {
    gap: 10,
  },
  btn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnLocation: {
    backgroundColor: '#3B82F6',
  },
  btnMap: {
    backgroundColor: '#10B981',
  },
  btnReset: {
    backgroundColor: '#EF4444',
  },
  btnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});