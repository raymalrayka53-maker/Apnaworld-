
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  ScrollView
} from 'react-native';

import { initializeApp, getApps, getApp } from 'firebase/app';

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';

// FIREBASE CONFIGURATION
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

const auth = getAuth(firebaseApp);

export default function App() {
  const [screen, setScreen] = useState('home');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return unsubscribe;
  }, []);

  const handleSubmit = async () => {
    if (screen === 'register' && !name.trim()) {
      Alert.alert('Error', 'Please enter your name.');
      return;
    }

    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      if (screen === 'register') {
        const result = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await updateProfile(result.user, {
          displayName: name.trim()
        });

        setUser(result.user);
        Alert.alert('Success', 'Welcome to ApnaWorld!');
      } else {
        const result = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        setUser(result.user);
        Alert.alert('Success', 'Login successful!');
      }

      setName('');
      setEmail('');
      setPassword('');
      setScreen('home');

    } catch (error) {
      let message = error.message;

      if (error.code === 'auth/email-already-in-use') {
        message = 'This email is already registered.';
      } else if (error.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else if (error.code === 'auth/weak-password') {
        message = 'Please use a stronger password.';
      } else if (
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/user-not-found'
      ) {
        message = 'Incorrect email or password.';
      }

      Alert.alert('Account Error', message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setScreen('home');
      Alert.alert('ApnaWorld', 'You have logged out.');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor="#FFFFFF"
        barStyle="dark-content"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.logoBox}>
            <Text style={styles.logoA}>A</Text>
            <View style={styles.peopleRow}>
              <View style={styles.personOne} />
              <View style={styles.personTwo} />
              <View style={styles.personThree} />
            </View>
          </View>

          <Text style={styles.brand}>
            Apna<Text style={styles.brandPink}>World</Text>
          </Text>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroTitle}>
            Welcome to your world
          </Text>

          <Text style={styles.heroDescription}>
            Discover people nearby, connect with friends
            and explore new cities across India.
          </Text>
        </View>

        {user ? (
          <View style={styles.card}>
            <Text style={styles.heading}>
              Welcome to ApnaWorld!
            </Text>

            <Text style={styles.description}>
              Hello, {user.displayName || 'User'}!
            </Text>

            <Text style={styles.userEmail}>
              {user.email}
            </Text>

            <Text style={styles.description}>
              Your account is successfully connected.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => Alert.alert(
                'ApnaWorld',
                'Your profile features are coming soon!'
              )}
            >
              <Text style={styles.primaryButtonText}>
                My Account
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleLogout}
            >
              <Text style={styles.secondaryButtonText}>
                Log Out
              </Text>
            </TouchableOpacity>
          </View>
        ) : screen === 'home' ? (
          <View style={styles.card}>
            <Text style={styles.heading}>
              Connect. Discover. Belong.
            </Text>

            <Text style={styles.description}>
              Your world is full of people waiting to connect.
              Start discovering today!
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setScreen('register')}
            >
              <Text style={styles.primaryButtonText}>
                Create Account
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setScreen('login')}
            >
              <Text style={styles.secondaryButtonText}>
                Already have an account? Log In
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.heading}>
              {screen === 'register'
                ? 'Create Your Account'
                : 'Welcome Back'}
            </Text>

            {screen === 'register' && (
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#999999"
                value={name}
                onChangeText={setName}
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#999999"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#999999"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading
                  ? 'Please wait...'
                  : screen === 'register'
                    ? 'Create Account'
                    : 'Log In'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setScreen('home')}
            >
              <Text style={styles.secondaryButtonText}>
                Back to Home
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Made with love in India
          </Text>

          <Text style={styles.footerSmall}>
            A World of People. Just for You.
          </Text>

          <Text style={styles.footerSmall}>
            For adults 18+
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 65,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#F2E9FF',
    borderWidth: 1,
    borderColor: '#E5D2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  logoA: {
    color: '#7838D8',
    fontSize: 27,
    fontWeight: '900',
    lineHeight: 29,
  },
  peopleRow: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 5,
    alignItems: 'center',
  },
  personOne: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#F04E9B',
    marginHorizontal: 2,
  },
  personTwo: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7838D8',
    marginHorizontal: 2,
  },
  personThree: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#F04E9B',
    marginHorizontal: 2,
  },
  brand: {
    fontSize: 25,
    fontWeight: '900',
    color: '#25213A',
    letterSpacing: -0.8,
  },
  brandPink: {
    color: '#A34BE8',
  },
  hero: {
    alignItems: 'center',
    marginBottom: 35,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: '#25213A',
    textAlign: 'center',
  },
  heroDescription: {
    fontSize: 15,
    lineHeight: 24,
    color: '#777386',
    textAlign: 'center',
    marginTop: 13,
    paddingHorizontal: 5,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EEEAF5',
    padding: 22,
    elevation: 4,
    shadowColor: '#7A55A5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  heading: {
    fontSize: 21,
    fontWeight: '800',
    color: '#29243B',
    textAlign: 'center',
    marginBottom: 15,
  },
  description: {
    fontSize: 14,
    color: '#777386',
    textAlign: 'center',
    lineHeight: 23,
  },
  userEmail: {
    fontSize: 14,
    color: '#7838D8',
    textAlign: 'center',
    marginVertical: 12,
  },
  input: {
    backgroundColor: '#FAF9FC',
    borderWidth: 1,
    borderColor: '#E9E4F0',
    borderRadius: 13,
    padding: 16,
    marginTop: 14,
    color: '#25213A',
    fontSize: 15,
  },
  primaryButton: {
    backgroundColor: '#813CE0',
    padding: 17,
    borderRadius: 14,
    marginTop: 25,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryButton: {
    padding: 15,
    borderRadius: 14,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: '#7838D8',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    marginTop: 55,
  },
  footerText: {
    color: '#6D6480',
    fontSize: 14,
    fontWeight: '600',
  },
  footerSmall: {
    color: '#A19AAA',
    fontSize: 12,
    marginTop: 8,
  },
});
