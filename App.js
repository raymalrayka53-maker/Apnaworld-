
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { initializeApp, getApps, getApp } from 'firebase/app';

import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDyPYItX74q8asl1mCmcfaVsGeJIxBCkqk",
  authDomain: "apnaworld-383a5.firebaseapp.com",
  projectId: "apnaworld-383a5",
  storageBucket: "apnaworld-383a5.firebasestorage.app",
  messagingSenderId: "15865577926",
  appId: "1:15865577926:web:440cdc647122b7d3d432c7"
};

// Initialize Firebase
const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

// Firebase persistent authentication
let auth;

try {
  auth = initializeAuth(firebaseApp, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error) {
  auth = getAuth(firebaseApp);
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [screen, setScreen] = useState('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [busy, setBusy] = useState(false);
  const [city, setCity] = useState('');

  // Check login status
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Register new account
  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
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
        auth,
        email.trim(),
        password
      );

      await updateProfile(result.user, {
        displayName: name.trim()
      });

      setUser(auth.currentUser);
      setScreen('home');

      Alert.alert('Success', 'Your ApnaWorld account has been created.');
    } catch (error) {
      Alert.alert('Registration Error', error.message);
    } finally {
      setBusy(false);
    }
  };

  // Login
  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('ApnaWorld', 'Please enter email and password.');
      return;
    }

    try {
      setBusy(true);

      await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      setScreen('home');
    } catch (error) {
      Alert.alert('Login Error', error.message);
    } finally {
      setBusy(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setScreen('login');
      setEmail('');
      setPassword('');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Loading screen
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>ApnaWorld loading...</Text>
      </View>
    );
  }

  // Login and Registration screens
  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.authContainer}>
        <Text style={styles.logo}>ApnaWorld</Text>

        <Text style={styles.tagline}>
          Connect With People Across India
        </Text>

        {screen === 'register' && (
          <TextInput
            style={styles.input}
            placeholder="Your Full Name"
            value={name}
            onChangeText={setName}
          />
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
          {busy ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>
              {screen === 'login' ? 'Login' : 'Create Account'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setScreen(screen === 'login' ? 'register' : 'login');
          }}
        >
          <Text style={styles.switchText}>
            {screen === 'login'
              ? "Don't have an account? Register"
              : 'Already have an account? Login'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // Home screen
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ApnaWorld</Text>
        <Text style={styles.headerSubtitle}>Your World, Your People</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {screen === 'home' && (
          <View>
            <Text style={styles.welcome}>
              Welcome to ApnaWorld!
            </Text>

            <Text style={styles.description}>
              Connect with people and make new friends across India.
            </Text>

            <TouchableOpacity
              style={styles.menuCard}
              onPress={() => setScreen('nearby')}
            >
              <Text style={styles.menuTitle}>Nearby People</Text>
              <Text style={styles.menuDescription}>
                Discover people around you.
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
                View your account details.
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === 'nearby' && (
          <View>
            <Text style={styles.pageTitle}>Nearby People</Text>
            <Text style={styles.description}>
              Discover people near your location.
            </Text>
            <Text style={styles.notice}>
              Location permission and user database connection
              are required for this feature.
            </Text>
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
              onPress={() => {
                if (!city.trim()) {
                  Alert.alert('ApnaWorld', 'Please enter a city name.');
                } else {
                  Alert.alert(
                    'City Search',
                    'City search will work after connecting the user database.'
                  );
                }
              }}
            >
              <Text style={styles.buttonText}>Search City</Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === 'profile' && (
          <View>
            <Text style={styles.pageTitle}>My Profile</Text>

            <View style={styles.profileCard}>
              <Text style={styles.profileName}>
                {user.displayName || 'ApnaWorld User'}
              </Text>

              <Text style={styles.profileEmail}>
                {user.email}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Text style={styles.buttonText}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => setScreen('home')}
        >
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => setScreen('nearby')}
        >
          <Text style={styles.navText}>Nearby</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => setScreen('city')}
        >
          <Text style={styles.navText}>City</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={() => setScreen('profile')}
        >
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// App styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6'
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff'
  },

  loadingText: {
    marginTop: 12,
    fontSize: 16
  },

  authContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#f3f4f6'
  },

  logo: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#2563eb',
    textAlign: 'center',
    marginBottom: 8
  },

  tagline: {
    fontSize: 15,
    color: '#555555',
    textAlign: 'center',
    marginBottom: 30
  },

  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dddddd',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    marginBottom: 15
  },

  primaryButton: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 5
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold'
  },

  switchText: {
    color: '#2563eb',
    textAlign: 'center',
    marginTop: 22,
    fontSize: 15
  },

  header: {
    backgroundColor: '#2563eb',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20
  },

  headerTitle: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: 'bold'
  },

  headerSubtitle: {
    color: '#e0e7ff',
    marginTop: 4,
    fontSize: 13
  },

  content: {
    padding: 20,
    paddingBottom: 30
  },

  welcome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 10
  },

  description: {
    fontSize: 16,
    color: '#555555',
    lineHeight: 24,
    marginBottom: 20
  },

  menuCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 2
  },

  menuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2563eb'
  },

  menuDescription: {
    fontSize: 14,
    color: '#666666',
    marginTop: 6
  },

  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 20
  },

  notice: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 10,
    color: '#555555',
    lineHeight: 23
  },

  profileCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20
  },

  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222222',
    marginBottom: 8
  },

  profileEmail: {
    fontSize: 15,
    color: '#555555'
  },

  logoutButton: {
    backgroundColor: '#dc2626',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center'
  },

  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#ffffff',
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#dddddd'
  },

  navButton: {
    paddingHorizontal: 5
  },

  navText: {
    color: '#2563eb',
    fontWeight: 'bold',
    fontSize: 13
  }
});
