
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, SafeAreaView
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

import { initializeApp, getApps, getApp } from 'firebase/app';

import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';

import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  deleteDoc
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDyPYItX74q8asl1mCmcfaVsGeJIxBCkqk',
  authDomain: 'apnaworld-383a5.firebaseapp.com',
  projectId: 'apnaworld-383a5',
  storageBucket: 'apnaworld-383a5.firebasestorage.app',
  messagingSenderId: '15865577926',
  appId: '1:15865577926:web:440cdc647122b7d3d432c7',
  measurementId: 'G-52W353WQYS'
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error) {
  auth = getAuth(app);
}

const db = getFirestore(app);

function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [isRegister, setIsRegister] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');

  const [profileName, setProfileName] = useState('');
  const [profileCity, setProfileCity] = useState('');
  const [cityVisible, setCityVisible] = useState(false);
  const [nearbyVisible, setNearbyVisible] = useState(false);

  const [screen, setScreen] = useState('home');
  const [people, setPeople] = useState([]);
  const [searchCityName, setSearchCityName] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);

      if (currentUser) {
        await loadProfile(currentUser.uid);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  async function loadProfile(uid) {
    try {
      const snap = await getDoc(doc(db, 'users', uid));

      if (snap.exists()) {
        const data = snap.data();
        setProfileName(data.name || '');
        setProfileCity(data.city || '');
        setCityVisible(data.cityVisible === true);
        setNearbyVisible(data.nearbyVisible === true);
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  }

  async function register() {
    if (!name.trim() || !city.trim() || !email.trim() || !password) {
      Alert.alert('Missing Information', 'Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Password', 'Password must be at least 6 characters.');
      return;
    }

    setBusy(true);

    try {
      const result = await createUserWithEmailAndPassword(
        auth, email.trim(), password
      );

      await setDoc(doc(db, 'users', result.user.uid), {
        name: name.trim(),
        city: city.trim(),
        cityVisible: false,
        nearbyVisible: false,
        createdAt: new Date().toISOString()
      });

      setProfileName(name.trim());
      setProfileCity(city.trim());

      Alert.alert('Success', 'Your account has been created.');
    } catch (error) {
      Alert.alert('Registration Error', error.message);
    }

    setBusy(false);
  }

  async function login() {
    if (!email.trim() || !password) {
      Alert.alert('Missing Information', 'Enter your email and password.');
      return;
    }

    setBusy(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      Alert.alert('Login Error', error.message);
    }

    setBusy(false);
  }

  async function saveProfile() {
    if (!user) return;

    if (!profileName.trim() || !profileCity.trim()) {
      Alert.alert('Missing Information', 'Enter your name and city.');
      return;
    }

    setBusy(true);

    try {
      let latitude = null;
      let longitude = null;

      if (nearbyVisible) {
        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (permission.status !== 'granted') {
          Alert.alert(
            'Location Permission',
            'Please allow location access to use Nearby People.'
          );
          setBusy(false);
          return;
        }

        const position = await Location.getCurrentPositionAsync({});
        latitude = Number(position.coords.latitude.toFixed(2));
        longitude = Number(position.coords.longitude.toFixed(2));
      }

      await setDoc(doc(db, 'users', user.uid), {
        name: profileName.trim(),
        city: profileCity.trim(),
        cityVisible,
        nearbyVisible,
        latitude,
        longitude
      }, { merge: true });

      if (cityVisible || nearbyVisible) {
        await setDoc(doc(db, 'publicProfiles', user.uid), {
          name: profileName.trim(),
          city: profileCity.trim(),
          cityVisible,
          nearbyVisible,
          latitude,
          longitude
        });
      } else {
        await deleteDoc(doc(db, 'publicProfiles', user.uid));
      }

      Alert.alert('Success', 'Your profile has been saved.');
    } catch (error) {
      Alert.alert('Save Error', error.message);
    }

    setBusy(false);
  }

  async function searchCity() {
    if (!searchCityName.trim()) {
      Alert.alert('Enter a City', 'Please enter the city you want to search.');
      return;
    }

    setBusy(true);
    setPeople([]);

    try {
      const snapshot = await getDocs(collection(db, 'publicProfiles'));

      const results = snapshot.docs
        .filter(item => item.id !== user.uid)
        .map(item => ({ id: item.id, ...item.data() }))
        .filter(person =>
          person.cityVisible === true &&
          (person.city || '').trim().toLowerCase() ===
          searchCityName.trim().toLowerCase()
        );

      setPeople(results);

      if (results.length === 0) {
        Alert.alert(
          'No Results',
          'No discoverable profiles were found in this city.'
        );
      }
    } catch (error) {
      Alert.alert('Search Error', error.message);
    }

    setBusy(false);
  }

  async function searchNearby() {
    setBusy(true);
    setPeople([]);

    try {
      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'Location Permission',
          'Please allow location access to find nearby people.'
        );
        setBusy(false);
        return;
      }

      const position = await Location.getCurrentPositionAsync({});
      const myLat = position.coords.latitude;
      const myLon = position.coords.longitude;

      const snapshot = await getDocs(collection(db, 'publicProfiles'));

      const results = snapshot.docs
        .filter(item => item.id !== user.uid)
        .map(item => {
          const person = item.data();

          if (
            person.nearbyVisible !== true ||
            typeof person.latitude !== 'number' ||
            typeof person.longitude !== 'number'
          ) {
            return null;
          }

          const distance = getDistance(
            myLat, myLon, person.latitude, person.longitude
          );

          return {
            id: item.id,
            name: person.name || 'User',
            city: person.city || '',
            distance
          };
        })
        .filter(person => person !== null && person.distance <= 100)
        .sort((a, b) => a.distance - b.distance);

      setPeople(results);

      if (results.length === 0) {
        Alert.alert(
          'No People Found',
          'No users with Nearby Visibility enabled were found within 100 KM.'
        );
      }
    } catch (error) {
      Alert.alert('Nearby Error', error.message);
    }

    setBusy(false);
  }

  async function logout() {
    try {
      await signOut(auth);
      setScreen('home');
      setPeople([]);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  }

  function goTo(nextScreen) {
    setScreen(nextScreen);
    setPeople([]);
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#405de6" />
        <Text style={styles.loadingText}>ApnaWorld Loading...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.authScreen}>
        <ScrollView contentContainerStyle={styles.authContainer}>
          <Text style={styles.logo}>ApnaWorld</Text>
          <Text style={styles.authSubtitle}>
            Connect. Discover. Explore.
          </Text>

          <Text style={styles.authHeading}>
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </Text>

          {isRegister && (
            <>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#888"
                value={name}
                onChangeText={setName}
              />

              <TextInput
                style={styles.input}
                placeholder="Your City"
                placeholderTextColor="#888"
                value={city}
                onChangeText={setCity}
              />
            </>
          )}

          <TextInput
            style={styles.input}
            placeholder="Email Address"
            placeholderTextColor="#888"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#888"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={isRegister ? register : login}
            disabled={busy}
          >
            <Text style={styles.primaryButtonText}>
              {busy ? 'Please Wait...' :
                isRegister ? 'Create Account' : 'Log In'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setIsRegister(!isRegister)}
            style={styles.switchAuth}
          >
            <Text style={styles.switchAuthText}>
              {isRegister
                ? 'Already have an account? Log In'
                : "Don't have an account? Sign Up"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.app}>
      <View style={styles.topBar}>
        <Text style={styles.logoSmall}>ApnaWorld</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
      >
        {screen === 'home' && (
          <View>
            <Text style={styles.pageTitle}>Home</Text>
            <Text style={styles.welcomeText}>
              Welcome, {profileName || 'User'}!
            </Text>
            <Text style={styles.subText}>
              Discover people and connect with your world.
            </Text>

            <Text style={styles.sectionTitle}>Discover People</Text>

            <View style={styles.storyRow}>
              <TouchableOpacity
                style={styles.storyItem}
                onPress={() => goTo('nearby')}
              >
                <View style={styles.storyCircle}>
                  <Text style={styles.storyIcon}>📍</Text>
                </View>
                <Text style={styles.storyLabel}>Nearby</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.storyItem}
                onPress={() => goTo('search')}
              >
                <View style={styles.storyCircle}>
                  <Text style={styles.storyIcon}>🌆</Text>
                </View>
                <Text style={styles.storyLabel}>By City</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.storyItem}
                onPress={() => goTo('profile')}
              >
                <View style={styles.storyCircle}>
                  <Text style={styles.storyIcon}>👤</Text>
                </View>
                <Text style={styles.storyLabel}>My Profile</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.feedCard}>
              <View style={styles.feedHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(profileName || 'U').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.feedUserInfo}>
                  <Text style={styles.feedUserName}>
                    {profileName || 'Your Profile'}
                  </Text>
                  <Text style={styles.feedLocation}>
                    {profileCity || 'Your City'}
                  </Text>
                </View>
              </View>

              <View style={styles.feedBanner}>
                <Text style={styles.feedBannerTitle}>Welcome to ApnaWorld</Text>
                <Text style={styles.feedBannerText}>
                  Meet new people, discover nearby profiles and explore
                  different cities.
                </Text>
              </View>

              <Text style={styles.feedCaption}>
                Start discovering people around you.
              </Text>

              <View style={styles.feedActions}>
                <TouchableOpacity onPress={() => goTo('nearby')}>
                  <Text style={styles.feedActionText}>📍 Nearby People</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => goTo('search')}>
                  <Text style={styles.feedActionText}>🔎 Explore Cities</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>Your Privacy Matters</Text>
              <Text style={styles.infoCardText}>
                You control whether your profile appears in City Search
                or Nearby Search. You can change these settings in your profile.
              </Text>
              <TouchableOpacity
                style={styles.outlineButton}
                onPress={() => goTo('profile')}
              >
                <Text style={styles.outlineButtonText}>Profile Settings</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {screen === 'nearby' && (
          <View>
            <Text style={styles.pageTitle}>Nearby People</Text>
            <Text style={styles.subText}>
              Discover people within 100 KM of your current location.
            </Text>

            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>Find People Near You</Text>
              <Text style={styles.infoCardText}>
                Only profiles with Nearby Visibility turned ON will appear.
              </Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={searchNearby}
                disabled={busy}
              >
                <Text style={styles.primaryButtonText}>
                  {busy ? 'Searching...' : 'Search Nearby People'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {screen === 'search' && (
          <View>
            <Text style={styles.pageTitle}>Explore Cities</Text>
            <Text style={styles.subText}>
              Search for people who have enabled City Visibility.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter city name"
              placeholderTextColor="#888"
              value={searchCityName}
              onChangeText={setSearchCityName}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={searchCity}
              disabled={busy}
            >
              <Text style={styles.primaryButtonText}>
                {busy ? 'Searching...' : 'Search City'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === 'profile' && (
          <View>
            <Text style={styles.pageTitle}>My Profile</Text>

            <View style={styles.profileHeader}>
              <View style={styles.profileAvatar}>
                <Text style={styles.profileAvatarText}>
                  {(profileName || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.profileDisplayName}>
                {profileName || 'Your Name'}
              </Text>
              <Text style={styles.profileDisplayCity}>
                {profileCity || 'Your City'}
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Your Name"
              placeholderTextColor="#888"
              value={profileName}
              onChangeText={setProfileName}
            />

            <Text style={styles.fieldLabel}>City</Text>
            <TextInput
              style={styles.input}
              placeholder="Your City"
              placeholderTextColor="#888"
              value={profileCity}
              onChangeText={setProfileCity}
            />

            <Text style={styles.sectionTitle}>Privacy Settings</Text>

            <TouchableOpacity
              style={styles.toggle}
              onPress={() => setCityVisible(!cityVisible)}
            >
              <View>
                <Text style={styles.toggleTitle}>City Visibility</Text>
                <Text style={styles.toggleDescription}>
                  Allow people to find you by city.
                </Text>
              </View>
              <Text style={[
                styles.toggleStatus,
                cityVisible ? styles.statusOn : styles.statusOff
              ]}>
                {cityVisible ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.toggle}
              onPress={() => setNearbyVisible(!nearbyVisible)}
            >
              <View>
                <Text style={styles.toggleTitle}>Nearby Visibility</Text>
                <Text style={styles.toggleDescription}>
                  Allow people nearby to discover your profile.
                </Text>
              </View>
              <Text style={[
                styles.toggleStatus,
                nearbyVisible ? styles.statusOn : styles.statusOff
              ]}>
                {nearbyVisible ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={saveProfile}
              disabled={busy}
            >
              <Text style={styles.primaryButtonText}>
                {busy ? 'Saving...' : 'Save Profile'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {people.map(person => (
          <View style={styles.personCard} key={person.id}>
            <View style={styles.personAvatar}>
              <Text style={styles.personAvatarText}>
                {(person.name || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.personDetails}>
              <Text style={styles.personName}>{person.name}</Text>
              <Text style={styles.personCity}>{person.city}</Text>
              {typeof person.distance === 'number' && (
                <Text style={styles.personDistance}>
                  {person.distance.toFixed(1)} KM away
                </Text>
              )}
            </View>
          </View>
        ))}

        {people.length > 0 && (
          <Text style={styles.resultCount}>
            {people.length} people found
          </Text>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => goTo('home')}
        >
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={[styles.navLabel, screen === 'home' && styles.navActive]}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => goTo('nearby')}
        >
          <Text style={styles.navIcon}>◎</Text>
          <Text style={[styles.navLabel, screen === 'nearby' && styles.navActive]}>
            Nearby
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => goTo('search')}
        >
          <Text style={styles.navIcon}>⌕</Text>
          <Text style={[styles.navLabel, screen === 'search' && styles.navActive]}>
            Search
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => goTo('profile')}
        >
          <Text style={styles.navIcon}>◉</Text>
          <Text style={[styles.navLabel, screen === 'profile' && styles.navActive]}>
            Profile
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 12,
    color: '#555'
  },
  authScreen: {
    flex: 1,
    backgroundColor: '#f7f8fc'
  },
  authContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 25
  },
  logo: {
    fontSize: 38,
    fontWeight: 'bold',
    color: '#405de6',
    textAlign: 'center',
    marginBottom: 8
  },
  authSubtitle: {
    fontSize: 15,
    color: '#777',
    textAlign: 'center',
    marginBottom: 40
  },
  authHeading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 20
  },
  input: {
    backgroundColor: '#f7f8fa',
    borderWidth: 1,
    borderColor: '#e1e4e8',
    padding: 15,
    borderRadius: 10,
    marginBottom: 14,
    fontSize: 16,
    color: '#222'
  },
  primaryButton: {
    backgroundColor: '#405de6',
    padding: 16,
    borderRadius: 10,
    marginTop: 8,
    marginBottom: 12
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center'
  },
  switchAuth: {
    padding: 12,
    alignItems: 'center'
  },
  switchAuthText: {
    color: '#405de6',
    fontSize: 15,
    fontWeight: '600'
  },
  topBar: {
    height: 58,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#eeeeee',
    backgroundColor: '#fff'
  },
  logoSmall: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#405de6'
  },
  logoutText: {
    color: '#405de6',
    fontSize: 14,
    fontWeight: '600'
  },
  content: {
    flex: 1,
    backgroundColor: '#fff'
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 30
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#222',
    marginBottom: 10
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5
  },
  subText: {
    fontSize: 14,
    color: '#777',
    lineHeight: 21,
    marginBottom: 20
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#222',
    marginTop: 12,
    marginBottom: 14
  },
  storyRow: {
    flexDirection: 'row',
    marginBottom: 22
  },
  storyItem: {
    alignItems: 'center',
    marginRight: 23
  },
  storyCircle: {
    width: 65,
    height: 65,
    borderRadius: 33,
    borderWidth: 2,
    borderColor: '#405de6',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f2ff'
  },
  storyIcon: {
    fontSize: 27
  },
  storyLabel: {
    marginTop: 6,
    fontSize: 12,
    color: '#444'
  },
  feedCard: {
    borderWidth: 1,
    borderColor: '#eeeeee',
    borderRadius: 13,
    overflow: 'hidden',
    marginBottom: 18,
    backgroundColor: '#fff'
  },
  feedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#405de6',
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 19
  },
  feedUserInfo: {
    marginLeft: 11
  },
  feedUserName: {
    fontWeight: 'bold',
    color: '#222',
    fontSize: 14
  },
  feedLocation: {
    color: '#888',
    fontSize: 12,
    marginTop: 3
  },
  feedBanner: {
    minHeight: 190,
    backgroundColor: '#e9edff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25
  },
  feedBannerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3348b8',
    textAlign: 'center',
    marginBottom: 12
  },
  feedBannerText: {
    fontSize: 15,
    lineHeight: 23,
    color: '#46527e',
    textAlign: 'center'
  },
  feedCaption: {
    paddingHorizontal: 14,
    paddingTop: 12,
    color: '#333',
    fontSize: 14
  },
  feedActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    marginTop: 12
  },
  feedActionText: {
    color: '#405de6',
    fontSize: 13,
    fontWeight: '600'
  },
  infoCard: {
    backgroundColor: '#f5f6ff',
    borderRadius: 13,
    padding: 18,
    marginBottom: 18
  },
  infoCardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#273b9b',
    marginBottom: 8
  },
  infoCardText: {
    color: '#555',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 12
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: '#405de6',
    padding: 12,
    borderRadius: 9,
    alignItems: 'center'
  },
  outlineButtonText: {
    color: '#405de6',
    fontWeight: 'bold'
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 20,
    marginBottom: 15
  },
  profileAvatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#405de6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  profileAvatarText: {
    fontSize: 38,
    color: '#fff',
    fontWeight: 'bold'
  },
  profileDisplayName: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#222'
  },
  profileDisplayCity: {
    fontSize: 14,
    color: '#777',
    marginTop: 4
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444',
    marginBottom: 7
  },
  toggle: {
    backgroundColor: '#f7f8fc',
    borderWidth: 1,
    borderColor: '#e7e9f0',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#333'
  },
  toggleDescription: {
    fontSize: 12,
    color: '#777',
    marginTop: 4,
    maxWidth: 220
  },
  toggleStatus: {
    fontWeight: 'bold',
    fontSize: 14
  },
  statusOn: {
    color: '#159447'
  },
  statusOff: {
    color: '#999'
  },
  personCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 12,
    marginTop: 12
  },
  personAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e9edff',
    alignItems: 'center',
    justifyContent: 'center'
  },
  personAvatarText: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#405de6'
  },
  personDetails: {
    marginLeft: 12,
    flex: 1
  },
  personName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222'
  },
  personCity: {
    fontSize: 13,
    color: '#777',
    marginTop: 3
  },
  personDistance: {
    fontSize: 12,
    color: '#405de6',
    marginTop: 4
  },
  resultCount: {
    textAlign: 'center',
    marginTop: 15,
    color: '#777'
  },
  bottomNav: {
    height: 65,
    borderTopWidth: 1,
    borderTopColor: '#e8e8e8',
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center'
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  navIcon: {
    fontSize: 25,
    color: '#555'
  },
  navLabel: {
    fontSize: 11,
    color: '#777',
    marginTop: 2
  },
  navActive: {
    color: '#405de6',
    fontWeight: 'bold'
  }
});
