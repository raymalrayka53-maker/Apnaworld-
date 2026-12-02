
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

import { initializeApp, getApps, getApp } from 'firebase/app';

import {
  initializeAuth, getAuth, getReactNativePersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  updateProfile, onAuthStateChanged, signOut
} from 'firebase/auth';

import {
  getFirestore, doc, setDoc, getDoc, deleteDoc,
  collection, getDocs, serverTimestamp
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDyPYItX74q8asl1mCmcfaVsGeJIxBCkqk",
  authDomain: "apnaworld-383a5.firebaseapp.com",
  projectId: "apnaworld-383a5",
  storageBucket: "apnaworld-383a5.firebasestorage.app",
  messagingSenderId: "15865577926",
  appId: "1:15865577926:web:440cdc647122b7d3d432c7"
};

const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

let auth;

try {
  auth = initializeAuth(firebaseApp, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error) {
  auth = getAuth(firebaseApp);
}

const db = getFirestore(firebaseApp);

const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [screen, setScreen] = useState('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('');
  const [profileCity, setProfileCity] = useState('');

  const [discoverable, setDiscoverable] = useState(false);
  const [nearbyVisible, setNearbyVisible] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  const loadProfile = async (currentUser) => {
    try {
      const snap = await getDoc(doc(db, 'users', currentUser.uid));

      if (snap.exists()) {
        const data = snap.data();
        setName(data.name || currentUser.displayName || '');
        setProfileCity(data.city || '');
        setDiscoverable(data.discoverable === true);
        setNearbyVisible(data.nearbyVisible === true);
      } else {
        setName(currentUser.displayName || '');
        setProfileCity('');
        setDiscoverable(false);
        setNearbyVisible(false);
      }
    } catch (error) {
      Alert.alert('Profile Error', error.message);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        await loadProfile(currentUser);
        setScreen('home');
      } else {
        setScreen('login');
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const saveProfile = async () => {
    if (!user) return;

    if (!profileCity.trim()) {
      Alert.alert('ApnaWorld', 'Please enter your city.');
      return;
    }

    try {
      setBusy(true);

      let latitude = null;
      let longitude = null;

      if (nearbyVisible) {
        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (permission.status !== 'granted') {
          Alert.alert(
            'Location Permission',
            'Nearby People માટે Location Permission આપવી જરૂરી છે.'
          );
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced
        });

        // Approximate coordinates, not exact GPS coordinates
        latitude = Math.round(position.coords.latitude * 100) / 100;
        longitude = Math.round(position.coords.longitude * 100) / 100;
      }

      await setDoc(doc(db, 'users', user.uid), {
        name: name.trim(),
        email: user.email || '',
        city: profileCity.trim(),
        discoverable,
        nearbyVisible,
        updatedAt: serverTimestamp()
      }, { merge: true });

      if (discoverable || nearbyVisible) {
        const publicData = {
          name: name.trim(),
          city: profileCity.trim().toLowerCase(),
          cityVisible: discoverable,
          nearbyVisible,
          updatedAt: serverTimestamp()
        };

        if (nearbyVisible) {
          publicData.latitude = latitude;
          publicData.longitude = longitude;
        }

        await setDoc(
          doc(db, 'publicProfiles', user.uid),
          publicData
        );
      } else {
        await deleteDoc(doc(db, 'publicProfiles', user.uid));
      }

      Alert.alert('Success', 'Your profile has been saved.');
    } catch (error) {
      Alert.alert('Save Error', error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() ||
        !password.trim() || !city.trim()) {
      Alert.alert('ApnaWorld', 'Please fill all details.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('ApnaWorld', 'Password must be at least 6 characters.');
      return;
    }

    try {
      setBusy(true);

      const result = await createUserWithEmailAndPassword(
        auth, email.trim(), password
      );

      await updateProfile(result.user, {
        displayName: name.trim()
      });

      await setDoc(doc(db, 'users', result.user.uid), {
        name: name.trim(),
        email: result.user.email,
        city: city.trim(),
        discoverable: false,
        nearbyVisible: false,
        createdAt: serverTimestamp()
      });

      setProfileCity(city.trim());
      setDiscoverable(false);
      setNearbyVisible(false);
      setUser(result.user);
      setScreen('home');

      Alert.alert('Success', 'Your ApnaWorld account has been created.');
    } catch (error) {
      Alert.alert('Registration Error', error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('ApnaWorld', 'Please enter email and password.');
      return;
    }

    try {
      setBusy(true);
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setScreen('home');
    } catch (error) {
      Alert.alert('Login Error', error.message);
    } finally {
      setBusy(false);
    }
  };

  const searchCity = async () => {
    if (!city.trim()) {
      Alert.alert('ApnaWorld', 'Please enter a city name.');
      return;
    }

    try {
      setBusy(true);
      setSearchResults([]);

      const result = await getDocs(collection(db, 'publicProfiles'));

      const people = result.docs
        .filter(item =>
          item.id !== user.uid &&
          item.data().cityVisible === true &&
          item.data().city === city.trim().toLowerCase()
        )
        .map(item => ({
          id: item.id,
          ...item.data()
        }));

      setSearchResults(people);

      if (people.length === 0) {
        Alert.alert(
          'ApnaWorld',
          'No discoverable people found in this city.'
        );
      }
    } catch (error) {
      Alert.alert('Search Error', error.message);
    } finally {
      setBusy(false);
    }
  };

  const searchNearby = async () => {
    try {
      setBusy(true);
      setSearchResults([]);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Location Permission',
          'Nearby search માટે Location Permission આપો.'
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });

      const result = await getDocs(collection(db, 'publicProfiles'));

      const people = result.docs
        .filter(item => {
          const data = item.data();

          return item.id !== user.uid &&
            data.nearbyVisible === true &&
            typeof data.latitude === 'number' &&
            typeof data.longitude === 'number';
        })
        .map(item => {
          const data = item.data();

          const distance = getDistance(
            position.coords.latitude,
            position.coords.longitude,
            data.latitude,
            data.longitude
          );

          return {
            id: item.id,
            ...data,
            distance
          };
        })
        .filter(person => person.distance <= 100)
        .sort((a, b) => a.distance - b.distance);

      setSearchResults(people);

      if (people.length === 0) {
        Alert.alert(
          'ApnaWorld',
          '100 km માં કોઈ Nearby People મળ્યા નથી.'
        );
      }
    } catch (error) {
      Alert.alert('Nearby Search Error', error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setEmail('');
      setPassword('');
      setScreen('login');
    } catch (error) {
      Alert.alert('Logout Error', error.message);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>ApnaWorld loading...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.authContainer}>
        <Text style={styles.logo}>ApnaWorld</Text>
        <Text style={styles.tagline}>
          Connect With People Across India
        </Text>

        {screen === 'register' && (
          <>
            <TextInput
              style={styles.input}
              placeholder="Your Full Name"
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={styles.input}
              placeholder="Your City"
              value={city}
              onChangeText={setCity}
            />
          </>
        )}

        <TextInput
          style={styles.input}
          placeholder="Email Address"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={screen === 'login' ? handleLogin : handleRegister}
          disabled={busy}
        >
          {busy ? <ActivityIndicator color="#fff" /> :
            <Text style={styles.buttonText}>
              {screen === 'login' ? 'Login' : 'Create Account'}
            </Text>}
        </TouchableOpacity>

        <TouchableOpacity onPress={() =>
          setScreen(screen === 'login' ? 'register' : 'login')
        }>
          <Text style={styles.switchText}>
            {screen === 'login'
              ? "Don't have an account? Register"
              : 'Already have an account? Login'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ApnaWorld</Text>
        <Text style={styles.headerSubtitle}>
          Your World, Your People
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {screen === 'home' && (
          <View>
            <Text style={styles.welcome}>Welcome to ApnaWorld!</Text>
            <Text style={styles.description}>
              Connect with people and make new friends across India.
            </Text>

            <TouchableOpacity
              style={styles.menuCard}
              onPress={() => setScreen('nearby')}
            >
              <Text style={styles.menuTitle}>Nearby People</Text>
              <Text style={styles.menuDescription}>
                Discover people within 100 km.
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuCard}
              onPress={() => setScreen('city')}
            >
              <Text style={styles.menuTitle}>Explore by City</Text>
              <Text style={styles.menuDescription}>
                Find people in your selected city.
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuCard}
              onPress={() => setScreen('profile')}
            >
              <Text style={styles.menuTitle}>My Profile</Text>
              <Text style={styles.menuDescription}>
                View and edit your account details.
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === 'nearby' && (
          <View>
            <Text style={styles.pageTitle}>Nearby People</Text>
            <Text style={styles.description}>
              Find people within approximately 100 km who have
              chosen to appear in Nearby Search.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={searchNearby}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.buttonText}>Find Nearby People</Text>}
            </TouchableOpacity>

            {searchResults.map(person => (
              <View key={person.id} style={styles.personCard}>
                <Text style={styles.menuTitle}>{person.name}</Text>
                <Text style={styles.menuDescription}>
                  {person.distance.toFixed(1)} km away (approx.)
                </Text>
              </View>
            ))}
          </View>
        )}

        {screen === 'city' && (
          <View>
            <Text style={styles.pageTitle}>Explore by City</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter city name"
              value={city}
              onChangeText={setCity}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={searchCity}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.buttonText}>Search City</Text>}
            </TouchableOpacity>

            {searchResults.map(person => (
              <View key={person.id} style={styles.personCard}>
                <Text style={styles.menuTitle}>{person.name}</Text>
                <Text style={styles.menuDescription}>{person.city}</Text>
              </View>
            ))}
          </View>
        )}

        {screen === 'profile' && (
          <View>
            <Text style={styles.pageTitle}>My Profile</Text>

            <Text style={styles.fieldLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Your name"
            />

            <Text style={styles.fieldLabel}>Email</Text>
            <Text style={styles.emailText}>{user.email}</Text>

            <Text style={styles.fieldLabel}>City</Text>
            <TextInput
              style={styles.input}
              value={profileCity}
              onChangeText={setProfileCity}
              placeholder="Your city"
            />

            <TouchableOpacity
              style={styles.visibilityButton}
              onPress={() => setDiscoverable(!discoverable)}
            >
              <Text style={styles.buttonText}>
                City Visibility: {discoverable ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.smallNote}>
              When ON, your name and city can appear in City Search.
            </Text>

            <TouchableOpacity
              style={styles.nearbyButton}
              onPress={() => setNearbyVisible(!nearbyVisible)}
            >
              <Text style={styles.buttonText}>
                Nearby Visibility: {nearbyVisible ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.smallNote}>
              When ON, your approximate location can be used
              for Nearby Search. Location permission is required.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={saveProfile}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color="#fff" /> :
                <Text style={styles.buttonText}>Save Profile</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Text style={styles.buttonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {['home', 'nearby', 'city', 'profile'].map(item => (
          <TouchableOpacity
            key={item}
            style={styles.navButton}
            onPress={() => {
              setSearchResults([]);
              setScreen(item);
            }}
          >
            <Text style={styles.navText}>
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  center: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: '#fff'
  },
  loadingText: { marginTop: 12, fontSize: 16 },
  authContainer: {
    flexGrow: 1, justifyContent: 'center', padding: 24,
    backgroundColor: '#f3f4f6'
  },
  logo: {
    fontSize: 34, fontWeight: 'bold', color: '#2563eb',
    textAlign: 'center', marginBottom: 8
  },
  tagline: {
    fontSize: 15, color: '#555', textAlign: 'center',
    marginBottom: 30
  },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd',
    borderRadius: 10, padding: 14, fontSize: 16, marginBottom: 15
  },
  primaryButton: {
    backgroundColor: '#2563eb', padding: 16, borderRadius: 10,
    alignItems: 'center', marginTop: 5
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  switchText: {
    color: '#2563eb', textAlign: 'center', marginTop: 22, fontSize: 15
  },
  header: {
    backgroundColor: '#2563eb', paddingTop: 50, paddingBottom: 20,
    paddingHorizontal: 20
  },
  headerTitle: { color: '#fff', fontSize: 25, fontWeight: 'bold' },
  headerSubtitle: { color: '#e0e7ff', marginTop: 4, fontSize: 13 },
  content: { padding: 20, paddingBottom: 30 },
  welcome: {
    fontSize: 24, fontWeight: 'bold', color: '#222', marginBottom: 10
  },
  description: {
    fontSize: 16, color: '#555', lineHeight: 24, marginBottom: 20
  },
  menuCard: {
    backgroundColor: '#fff', padding: 20, borderRadius: 12,
    marginBottom: 15, elevation: 2
  },
  menuTitle: { fontSize: 18, fontWeight: 'bold', color: '#2563eb' },
  menuDescription: { fontSize: 14, color: '#666', marginTop: 6 },
  pageTitle: {
    fontSize: 24, fontWeight: 'bold', color: '#222', marginBottom: 20
  },
  personCard: {
    backgroundColor: '#fff', padding: 16, borderRadius: 10,
    marginTop: 12
  },
  fieldLabel: {
    fontSize: 15, fontWeight: 'bold', marginBottom: 7, color: '#333'
  },
  emailText: { fontSize: 15, color: '#555', marginBottom: 18 },
  visibilityButton: {
    backgroundColor: '#0f766e', padding: 14,
    borderRadius: 10, alignItems: 'center'
  },
  nearbyButton: {
    backgroundColor: '#7c3aed', padding: 14,
    borderRadius: 10, alignItems: 'center'
  },
  smallNote: {
    fontSize: 13, color: '#666', lineHeight: 20,
    marginTop: 8, marginBottom: 12
  },
  logoutButton: {
    backgroundColor: '#dc2626', padding: 15,
    borderRadius: 10, alignItems: 'center', marginTop: 15
  },
  bottomNav: {
    flexDirection: 'row', justifyContent: 'space-around',
    backgroundColor: '#fff', paddingVertical: 15,
    borderTopWidth: 1, borderTopColor: '#ddd'
  },
  navButton: { paddingHorizontal: 5 },
  navText: { color: '#2563eb', fontWeight: 'bold', fontSize: 13 }
});
