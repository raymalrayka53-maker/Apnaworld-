
import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert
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
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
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
      Alert.alert('માહિતી', 'બધી વિગતો ભરો.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Password', 'Password ઓછામાં ઓછો 6 અક્ષરનો હોવો જોઈએ.');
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

      Alert.alert('સફળતા', 'તમારું Account બની ગયું છે.');
    } catch (error) {
      Alert.alert('Registration Error', error.message);
    }

    setBusy(false);
  }

  async function login() {
    if (!email.trim() || !password) {
      Alert.alert('માહિતી', 'Email અને Password લખો.');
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
      Alert.alert('માહિતી', 'નામ અને શહેર લખો.');
      return;
    }

    setBusy(true);

    try {
      let latitude = null;
      let longitude = null;

      if (nearbyVisible) {
        const permission = await Location.requestForegroundPermissionsAsync();

        if (permission.status !== 'granted') {
          Alert.alert(
            'Location Permission',
            'Nearby શોધવા માટે Location Permission આપવી જરૂરી છે.'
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

      Alert.alert('સફળતા', 'તમારી Profile Save થઈ ગઈ છે.');
    } catch (error) {
      Alert.alert('Save Error', error.message);
    }

    setBusy(false);
  }

  async function searchCity() {
    if (!searchCityName.trim()) {
      Alert.alert('શહેર લખો', 'કયું શહેર શોધવું છે તે લખો.');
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
        Alert.alert('પરિણામ નથી', 'આ શહેરમાં કોઈ Discoverable Profile મળી નથી.');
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
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert('Location', 'Nearby શોધવા Location Permission આપો.');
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
          'કોઈ વ્યક્તિ મળી નથી',
          'તમારી આસપાસ 100 કિમી સુધી કોઈ Nearby Visibility ON કરનાર વ્યક્તિ મળી નથી.'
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

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1769aa" />
        <Text>ApnaWorld Loading...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.logo}>ApnaWorld</Text>
        <Text style={styles.heading}>નવા લોકો સાથે જોડાઓ</Text>

        <TextInput
          style={styles.input}
          placeholder="તમારું નામ (Registration માટે)"
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={styles.input}
          placeholder="તમારું શહેર (Registration માટે)"
          value={city}
          onChangeText={setCity}
        />

        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.button} onPress={register} disabled={busy}>
          <Text style={styles.buttonText}>
            {busy ? 'Please Wait...' : 'નવું Account બનાવો'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button2} onPress={login} disabled={busy}>
          <Text style={styles.buttonText}>Login કરો</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.logo}>ApnaWorld</Text>

      <Text style={styles.heading}>
        {screen === 'home' ? 'Home' :
          screen === 'profile' ? 'My Profile' :
          screen === 'nearby' ? 'Nearby People' : 'Search by City'}
      </Text>

      {screen === 'home' && (
        <View>
          <Text style={styles.welcome}>
            સ્વાગત છે, {profileName || 'User'}!
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => setScreen('nearby')}
          >
            <Text style={styles.buttonText}>100 KM સુધી Nearby People શોધો</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => setScreen('city')}
          >
            <Text style={styles.buttonText}>શહેર પ્રમાણે લોકો શોધો</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={() => setScreen('profile')}
          >
            <Text style={styles.buttonText}>My Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button2} onPress={logout}>
            <Text style={styles.buttonText}>Logout</Text>
          </TouchableOpacity>
        </View>
      )}

      {screen === 'profile' && (
        <View>
          <TextInput
            style={styles.input}
            placeholder="તમારું નામ"
            value={profileName}
            onChangeText={setProfileName}
          />

          <TextInput
            style={styles.input}
            placeholder="તમારું શહેર"
            value={profileCity}
            onChangeText={setProfileCity}
          />

          <TouchableOpacity
            style={styles.toggle}
            onPress={() => setCityVisible(!cityVisible)}
          >
            <Text style={styles.toggleText}>
              City Visibility: {cityVisible ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toggle}
            onPress={() => setNearbyVisible(!nearbyVisible)}
          >
            <Text style={styles.toggleText}>
              Nearby Visibility: {nearbyVisible ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={saveProfile}
            disabled={busy}
          >
            <Text style={styles.buttonText}>
              {busy ? 'Saving...' : 'Save Profile'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {screen === 'nearby' && (
        <View>
          <Text style={styles.info}>
            તમારી આસપાસ 100 કિમી સુધી Nearby Visibility ON કરનાર લોકોને શોધો.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={searchNearby}
            disabled={busy}
          >
            <Text style={styles.buttonText}>
              {busy ? 'Searching...' : 'Search Nearby People'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {screen === 'city' && (
        <View>
          <TextInput
            style={styles.input}
            placeholder="શહેરનું નામ લખો"
            value={searchCityName}
            onChangeText={setSearchCityName}
          />

          <TouchableOpacity
            style={styles.button}
            onPress={searchCity}
            disabled={busy}
          >
            <Text style={styles.buttonText}>
              {busy ? 'Searching...' : 'Search City'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {people.map(person => (
        <View style={styles.personCard} key={person.id}>
          <Text style={styles.personName}>{person.name}</Text>
          <Text style={styles.info}>{person.city}</Text>
          {typeof person.distance === 'number' && (
            <Text style={styles.info}>
              અંતર: {person.distance.toFixed(1)} KM
            </Text>
          )}
        </View>
      ))}

      {screen !== 'home' && (
        <TouchableOpacity
          style={styles.button2}
          onPress={() => {
            setScreen('home');
            setPeople([]);
          }}
        >
          <Text style={styles.buttonText}>Home પર પાછા જાઓ</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 22,
    paddingTop: 55,
    backgroundColor: '#f4f7fb'
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  logo: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#1769aa',
    textAlign: 'center',
    marginBottom: 15
  },
  heading: {
    fontSize: 23,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 22,
    color: '#222'
  },
  welcome: {
    fontSize: 19,
    textAlign: 'center',
    marginBottom: 20
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#d5dce5',
    padding: 14,
    borderRadius: 9,
    marginBottom: 13,
    fontSize: 16
  },
  button: {
    backgroundColor: '#1769aa',
    padding: 15,
    borderRadius: 9,
    marginTop: 10,
    marginBottom: 10
  },
  button2: {
    backgroundColor: '#444',
    padding: 15,
    borderRadius: 9,
    marginTop: 10,
    marginBottom: 10
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center'
  },
  toggle: {
    backgroundColor: '#e2edfa',
    padding: 15,
    borderRadius: 9,
    marginBottom: 12
  },
  toggleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#174e7b'
  },
  info: {
    fontSize: 15,
    color: '#555',
    marginBottom: 8
  },
  personCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e0e5eb'
  },
  personName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5
  }
});
