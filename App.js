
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

  const handleSubmit = () => {
    if (screen === 'register' && !name.trim()) {
      Alert.alert('માહિતી અધૂરી છે', 'તમારું નામ લખો.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      Alert.alert('માહિતી અધૂરી છે', 'બધી વિગતો ભરો.');
      return;
    }
    Alert.alert('ApnaWorld', 'Firebase જોડવાનું હજુ બાકી છે.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#080611" barStyle="light-content" />

      <View style={styles.glowOne} />
      <View style={styles.glowTwo} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>A</Text>
          <Text style={styles.logoPeople}>● ● ●</Text>
        </View>

        <Text style={styles.logo}>
          Apna<Text style={styles.pink}>World</Text>
        </Text>

        <Text style={styles.tagline}>
          Connect • Discover • Make Friends
        </Text>

        <View style={styles.line} />

        {screen === 'home' ? (
          <View style={styles.card}>
            <Text style={styles.heading}>તમારી દુનિયામાં સ્વાગત છે ❤️</Text>
            <Text style={styles.description}>
              નવા મિત્રો શોધો, નજીકના લોકો સાથે જોડાઓ
              અને તમારી પોતાની દુનિયા બનાવો.
            </Text>

            <TouchableOpacity
              style={styles.button}
              onPress={() => setScreen('register')}
            >
              <Text style={styles.buttonText}>
                ✨  નવું એકાઉન્ટ બનાવો
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineButton}
              onPress={() => setScreen('login')}
            >
              <Text style={styles.outlineText}>
                પહેલેથી એકાઉન્ટ છે? લોગિન કરો
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.heading}>
              {screen === 'register' ? 'નવું એકાઉન્ટ બનાવો' : 'ફરી સ્વાગત છે ❤️'}
            </Text>

            {screen === 'register' && (
              <TextInput
                style={styles.input}
                placeholder="તમારું નામ"
                placeholderTextColor="#999"
                value={name}
                onChangeText={setName}
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="ઈમેલ એડ્રેસ"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <TextInput
              style={styles.input}
              placeholder="પાસવર્ડ"
              placeholderTextColor="#999"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={styles.button}
              onPress={handleSubmit}
            >
              <Text style={styles.buttonText}>
                {screen === 'register' ? 'એકાઉન્ટ બનાવો' : 'લોગિન કરો'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineButton}
              onPress={() => setScreen('home')}
            >
              <Text style={styles.outlineText}>← પાછા જાઓ</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.footer}>
          Made with ❤️ in India
        </Text>
        <Text style={styles.footerSmall}>
          A World of People... Just for You
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080611',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
    paddingVertical: 40,
  },
  glowOne: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: '#451080',
    opacity: 0.35,
    top: -100,
    right: -100,
  },
  glowTwo: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#9D075E',
    opacity: 0.22,
    bottom: -100,
    left: -100,
  },
  logoCircle: {
    width: 105,
    height: 105,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#D63BFF',
    backgroundColor: '#211039',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    elevation: 12,
  },
  logoIcon: {
    color: '#FFFFFF',
    fontSize: 62,
    fontWeight: '900',
    lineHeight: 68,
  },
  logoPeople: {
    color: '#FF42C8',
    fontSize: 10,
    letterSpacing: 3,
  },
  logo: {
    fontSize: 39,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  pink: {
    color: '#F23ACB',
  },
  tagline: {
    color: '#C5A9E8',
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },
  line: {
    width: 90,
    height: 3,
    backgroundColor: '#D83BEB',
    borderRadius: 5,
    marginTop: 22,
  },
  card: {
    width: '100%',
    backgroundColor: '#171124',
    borderWidth: 1,
    borderColor: '#59316F',
    padding: 23,
    borderRadius: 24,
    marginTop: 32,
    elevation: 8,
  },
  heading: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 18,
  },
  description: {
    color: '#C8BED5',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 25,
  },
  input: {
    backgroundColor: '#292039',
    borderWidth: 1,
    borderColor: '#563B70',
    borderRadius: 13,
    padding: 16,
    marginTop: 15,
    color: '#FFFFFF',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#A52BCE',
    padding: 17,
    borderRadius: 14,
    marginTop: 25,
    elevation: 5,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 17,
    fontWeight: 'bold',
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: '#C13AE6',
    padding: 15,
    borderRadius: 14,
    marginTop: 15,
  },
  outlineText: {
    color: '#F1B7FF',
    textAlign: 'center',
    fontSize: 15,
  },
  footer: {
    color: '#D4B4E8',
    marginTop: 35,
    fontSize: 14,
  },
  footerSmall: {
    color: '#88749E',
    marginTop: 8,
    fontSize: 12,
  },
});
