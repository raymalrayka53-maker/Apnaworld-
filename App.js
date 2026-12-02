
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

const firebaseConfig = {
  apiKey: "AIzaSySyPYItX74q8asl1mCmcfaVsGeJIxBCkqk",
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

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('Home');
  const [city, setCity] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, currentUser => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('ApnaWorld', 'Please enter email and password');
      return;
    }

    try {
      if (register) {
        if (!name.trim()) {
          Alert.alert('ApnaWorld', 'Please enter your full name');
          return;
        }

        const result = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await updateProfile(result.user, {
          displayName: name.trim()
        });

        setUser(result.user);
      } else {
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
      }
    } catch (error) {
      Alert.alert('ApnaWorld', error.message);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setTab('Home');
    } catch (error) {
      Alert.alert('Logout Error', error.message);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1769e0" />
        <Text>Loading ApnaWorld...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={styles.authPage}>
        <Text style={styles.logo}>ApnaWorld</Text>
        <Text style={styles.tagline}>
          Connect with people across India
        </Text>

        {register && (
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            value={name}
            onChangeText={setName}
          />
        )}

        <TextInput
          style={styles.input}
          placeholder="Email Address"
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

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleAuth}
        >
          <Text style={styles.buttonText}>
            {register ? 'Create Account' : 'Login'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setRegister(!register)}
        >
          <Text style={styles.switchText}>
            {register
              ? 'Already have an account? Login'
              : 'New here? Create Account'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerLogo}>ApnaWorld</Text>
        <Text style={styles.headerSmall}>
          Connect • Discover • Share
        </Text>
      </View>

      <ScrollView style={styles.content}>
        {tab === 'Home' && (
          <View>
            <Text style={styles.welcome}>
              Welcome, {user.displayName || 'Friend'}!
            </Text>

            <Text style={styles.subtitle}>
              Discover people from across India.
            </Text>

            <TouchableOpacity
              style={styles.featureCard}
              onPress={() => setTab('Nearby')}
            >
              <Text style={styles.featureTitle}>
                📍 Nearby People
              </Text>
              <Text>
                Discover people around your location
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.featureCard}
              onPress={() => setTab('City')}
            >
              <Text style={styles.featureTitle}>
                🏙️ Search by City
              </Text>
              <Text>
                Find people in any Indian city
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.featureCard}
              onPress={() => setTab('Profile')}
            >
              <Text style={styles.featureTitle}>
                👤 My Profile
              </Text>
              <Text>
                View your account details
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {tab === 'Nearby' && (
          <View>
            <Text style={styles.pageTitle}>
              Nearby People
            </Text>

            <Text style={styles.subtitle}>
              Discover people near your location.
            </Text>

            <View style={styles.emptyCard}>
              <Text style={styles.featureTitle}>
                People will appear here
              </Text>
              <Text>
                Location permission and user database connection
                are needed to show nearby people.
              </Text>
            </View>
          </View>
        )}

        {tab === 'City' && (
          <View>
            <Text style={styles.pageTitle}>
              Search by City
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter city name"
              value={city}
              onChangeText={setCity}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() =>
                Alert.alert(
                  'City Search',
                  'City search will work after connecting the user database.'
                )
              }
            >
              <Text style={styles.buttonText}>
                Search
              </Text>
            </TouchableOpacity>

            <Text style={styles.subtitle}>
              Find people from cities across India.
            </Text>
          </View>
        )}

        {tab === 'Profile' && (
          <View>
            <Text style={styles.pageTitle}>
              My Profile
            </Text>

            <View style={styles.emptyCard}>
              <Text style={styles.featureTitle}>
                {user.displayName || 'ApnaWorld User'}
              </Text>

              <Text>{user.email}</Text>

              <Text style={styles.subtitle}>
                Account created successfully
              </Text>
            </View>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Text style={styles.buttonText}>
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        {['Home', 'Nearby', 'City', 'Profile'].map(item => (
          <TouchableOpacity
            key={item}
            style={styles.navItem}
            onPress={() => setTab(item)}
          >
            <Text
              style={[
                styles.navText,
                tab === item && styles.activeNav
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f7fc'
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  authPage: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24
  },
  logo: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#1769e0',
    textAlign: 'center'
  },
  tagline: {
    textAlign: 'center',
    color: '#666',
    marginBottom: 30
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
    fontSize: 16
  },
  primaryButton: {
    backgroundColor: '#1769e0',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 10
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16
  },
  switchText: {
    textAlign: 'center',
    color: '#1769e0',
    marginTop: 18
  },
  header: {
    backgroundColor: '#1769e0',
    padding: 20,
    paddingTop: 48
  },
  headerLogo: {
    color: '#fff',
    fontSize: 26,
    fontWeight: 'bold'
  },
  headerSmall: {
    color: '#e5edff',
    marginTop: 4
  },
  content: {
    flex: 1,
    padding: 18
  },
  welcome: {
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 10
  },
  subtitle: {
    color: '#666',
    marginTop: 10,
    marginBottom: 18
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: 'bold',
    marginBottom: 16
  },
  featureCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 14,
    marginBottom: 15,
    elevation: 2
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8
  },
  emptyCard: {
    backgroundColor: '#fff',
    padding: 22,
    borderRadius: 14,
    marginTop: 12
  },
  logoutButton: {
    backgroundColor: '#d93636',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#ddd'
  },
  navItem: {
    paddingHorizontal: 5
  },
  navText: {
    color: '#666',
    fontWeight: '600'
  },
  activeNav: {
    color: '#1769e0',
    fontWeight: 'bold'
  }
});
