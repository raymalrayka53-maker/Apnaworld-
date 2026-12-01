
import React, { useState } from 'react';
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

export default function App() {
  const [screen, setScreen] = useState('home');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleRegister = () => {
    if (!name || !email || !password) {
      Alert.alert('માહિતી અધૂરી છે', 'બધી વિગતો ભરો.');
      return;
    }
    Alert.alert('સરસ!', 'રજીસ્ટ્રેશન સ્ક્રીન તૈયાર છે. Firebase જોડવાનું બાકી છે.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#3157D5" barStyle="light-content" />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>ApnaWorld</Text>
        <Text style={styles.tagline}>તમારી દુનિયા, તમારા લોકો ❤️</Text>

        {screen === 'home' ? (
          <View style={styles.card}>
            <Text style={styles.heading}>સ્વાગત છે!</Text>
            <Text style={styles.description}>
              નવા મિત્રો શોધો, નજીકના લોકો સાથે જોડાઓ અને તમારી દુનિયા બનાવો.
            </Text>

            <TouchableOpacity
              style={styles.button}
              onPress={() => setScreen('register')}
            >
              <Text style={styles.buttonText}>નવું એકાઉન્ટ બનાવો</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => setScreen('login')}
            >
              <Text style={styles.loginText}>પહેલેથી એકાઉન્ટ છે? લોગિન કરો</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.heading}>
              {screen === 'register' ? 'રજીસ્ટ્રેશન' : 'લોગિન'}
            </Text>

            {screen === 'register' && (
              <TextInput
                style={styles.input}
                placeholder="તમારું નામ"
                value={name}
                onChangeText={setName}
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="ઈમેલ એડ્રેસ"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <TextInput
              style={styles.input}
              placeholder="પાસવર્ડ"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={styles.button}
              onPress={() => {
                if (screen === 'register') {
                  handleRegister();
                } else {
                  Alert.alert('લોગિન', 'Firebase જોડવાનું બાકી છે.');
                }
              }}
            >
              <Text style={styles.buttonText}>
                {screen === 'register' ? 'એકાઉન્ટ બનાવો' : 'લોગિન કરો'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={() => setScreen('home')}
            >
              <Text style={styles.loginText}>પાછા જાઓ</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.footer}>Made with ❤️ in India</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FF',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#3157D5',
  },
  tagline: {
    fontSize: 16,
    color: '#555',
    marginTop: 8,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 20,
    marginTop: 35,
    elevation: 4,
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#222',
    textAlign: 'center',
    marginBottom: 15,
  },
  description: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  input: {
    backgroundColor: '#F3F6FF',
    borderRadius: 10,
    padding: 15,
    marginTop: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#3157D5',
    padding: 16,
    borderRadius: 12,
    width: '100%',
    marginTop: 25,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 17,
    fontWeight: 'bold',
  },
  loginButton: {
    padding: 15,
    alignItems: 'center',
    marginTop: 5,
  },
  loginText: {
    color: '#3157D5',
    fontSize: 15,
  },
  footer: {
    marginTop: 35,
    color: '#888',
  },
});
