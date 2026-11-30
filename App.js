
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar
} from 'react-native';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Text style={styles.logo}>ApnaWorld</Text>
      <Text style={styles.tagline}>
        તમારી દુનિયા, તમારા લોકો
      </Text>

      <View style={styles.card}>
        <Text style={styles.heading}>સ્વાગત છે!</Text>
        <Text style={styles.description}>
          નવા મિત્રો શોધો અને લોકો સાથે જોડાઓ.
        </Text>

        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>શરૂ કરો</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.loginButton}>
          <Text style={styles.loginText}>લોગિન કરો</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>Made with ❤️ in India</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#3157D5'
  },
  tagline: {
    fontSize: 16,
    color: '#555',
    marginTop: 8
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 20,
    marginTop: 40,
    alignItems: 'center',
    elevation: 4
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#222'
  },
  description: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginTop: 12
  },
  button: {
    backgroundColor: '#3157D5',
    padding: 15,
    borderRadius: 12,
    width: '100%',
    marginTop: 25
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 17,
    fontWeight: 'bold'
  },
  loginButton: {
    padding: 15,
    marginTop: 5
  },
  loginText: {
    color: '#3157D5',
    fontSize: 16
  },
  footer: {
    marginTop: 35,
    color: '#888'
  }
});

