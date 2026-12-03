
import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, SafeAreaView,
  Image, FlatList, StatusBar
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";

import { initializeApp, getApps } from "firebase/app";
import {
  initializeAuth, getAuth, getReactNativePersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "firebase/auth";
import {
  getFirestore, doc, setDoc, getDoc, addDoc, getDocs,
  collection, query, where, orderBy, limit, onSnapshot,
  serverTimestamp, updateDoc, arrayUnion, arrayRemove
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDyPYItX74q8asl1mCmcfaVsGeJIxBCkqk",
  authDomain: "apnaworld-383a5.firebaseapp.com",
  projectId: "apnaworld-383a5",
  storageBucket: "apnaworld-383a5.firebasestorage.app",
  messagingSenderId: "15865577926",
  appId: "1:15865577926:web:440cdc647122b7d3d432c7",
  measurementId: "G-52W353WQYS"
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch {
  auth = getAuth(app);
}
const db = getFirestore(app);

const clean = v => String(v || "").trim();
const chatId = (a, b) => [a, b].sort().join("_");

function Button({ title, onPress, secondary }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.button, secondary && styles.secondary]}
    >
      <Text style={[styles.buttonText, secondary && { color: "#1877F2" }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function Input({ value, onChangeText, placeholder, secure }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#9299A5"
      secureTextEntry={secure}
      autoCapitalize="none"
      style={styles.input}
    />
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("login");
  const [screen, setScreen] = useState("Home");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [search, setSearch] = useState("");
  const [caption, setCaption] = useState("");
  const [chatText, setChatText] = useState("");

  const [posts, setPosts] = useState([]);
  const [people, setPeople] = useState([]);
  const [following, setFollowing] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatPerson, setChatPerson] = useState(null);

  const [privateAccount, setPrivateAccount] = useState(false);
  const [cityVisible, setCityVisible] = useState(true);
  const [nearbyVisible, setNearbyVisible] = useState(true);

  async function loadProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    const data = snap.exists() ? snap.data() : {
      uid, name: "", email: auth.currentUser?.email || "",
      city: "", bio: "", photoUrl: "", privateAccount: false,
      cityVisible: true, nearbyVisible: true
    };

    if (!snap.exists()) await setDoc(doc(db, "users", uid), data);

    setProfile(data);
    setName(data.name || "");
    setCity(data.city || "");
    setBio(data.bio || "");
    setPrivateAccount(!!data.privateAccount);
    setCityVisible(data.cityVisible !== false);
    setNearbyVisible(data.nearbyVisible !== false);

    // Public profile never contains email or exact GPS coordinates.
    await setDoc(doc(db, "publicProfiles", uid), {
      uid,
      name: data.name || "",
      city: data.cityVisible === false ? "" : (data.city || ""),
      bio: data.bio || "",
      photoUrl: data.photoUrl || "",
      privateAccount: !!data.privateAccount,
      cityVisible: data.cityVisible !== false,
      nearbyVisible: data.nearbyVisible !== false,
      updatedAt: serverTimestamp()
    });
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async current => {
      setUser(current);
      try {
        if (current) await loadProfile(current.uid);
        else setProfile(null);
      } catch (e) {
        Alert.alert("Account error", e.message);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubPosts = onSnapshot(
      query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(50)),
      snap => setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log(e.message)
    );

    const unsubFollows = onSnapshot(
      query(collection(db, "follows"), where("followerUid", "==", user.uid)),
      snap => setFollowing(snap.docs.map(d => d.data().followingUid))
    );

    return () => {
      unsubPosts();
      unsubFollows();
    };
  }, [user]);

  async function register() {
    if (!clean(name) || !clean(email) || password.length < 6) {
      return Alert.alert("Required", "Enter your name, email and password (minimum 6 characters).");
    }
    try {
      setBusy(true);
      const result = await createUserWithEmailAndPassword(auth, clean(email), password);
      const data = {
        uid: result.user.uid, name: clean(name), email: clean(email),
        city: clean(city), bio: "", photoUrl: "",
        privateAccount: false, cityVisible: true, nearbyVisible: true,
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, "users", result.user.uid), data);
      await loadProfile(result.user.uid);
    } catch (e) {
      Alert.alert("Registration failed", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    try {
      setBusy(true);
      await signInWithEmailAndPassword(auth, clean(email), password);
    } catch (e) {
      Alert.alert("Login failed", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile() {
    if (!clean(name)) return Alert.alert("Name required");
    try {
      setBusy(true);
      await updateDoc(doc(db, "users", user.uid), {
        name: clean(name), city: clean(city), bio: clean(bio),
        privateAccount, cityVisible, nearbyVisible,
        updatedAt: serverTimestamp()
      });
      await loadProfile(user.uid);
      Alert.alert("Saved", "Profile updated.");
    } catch (e) {
      Alert.alert("Profile error", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function discoverPeople() {
    try {
      const snap = await getDocs(
        query(collection(db, "publicProfiles"), limit(100))
      );
      const rows = snap.docs
        .map(d => d.data())
        .filter(p => p.uid !== user.uid)
        .filter(p => !search || (
          (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
          (p.city || "").toLowerCase().includes(search.toLowerCase())
        ));
      setPeople(rows);
    } catch (e) {
      Alert.alert("Discovery error", e.message);
    }
  }

  async function followPerson(person) {
    if (!person?.uid || person.uid === user.uid) return;
    const id = `${user.uid}_${person.uid}`;
    try {
      if (following.includes(person.uid)) {
        const snap = await getDoc(doc(db, "follows", id));
        if (snap.exists()) {
          const { deleteDoc } = await import("firebase/firestore");
          await deleteDoc(doc(db, "follows", id));
        }
      } else if (person.privateAccount) {
        await setDoc(doc(db, "followRequests", id), {
          fromUid: user.uid, toUid: person.uid,
          createdAt: serverTimestamp()
        });
        Alert.alert("Request sent", "Follow request sent.");
      } else {
        await setDoc(doc(db, "follows", id), {
          followerUid: user.uid,
          followingUid: person.uid,
          createdAt: serverTimestamp()
        });
      }
    } catch (e) {
      Alert.alert("Follow error", e.message);
    }
  }

  async function createPost() {
    if (!clean(caption)) return Alert.alert("Write something first.");
    try {
      await addDoc(collection(db, "posts"), {
        uid: user.uid,
        name: profile?.name || name,
        caption: clean(caption),
        photoUrl: "",
        createdAt: serverTimestamp(),
        likes: [],
        commentsCount: 0
      });
      setCaption("");
      setScreen("Home");
    } catch (e) {
      Alert.alert("Post error", e.message);
    }
  }

  async function likePost(post) {
    try {
      const ref = doc(db, "posts", post.id);
      await updateDoc(ref, {
        likes: (post.likes || []).includes(user.uid)
          ? arrayRemove(user.uid)
          : arrayUnion(user.uid)
      });
    } catch (e) {
      Alert.alert("Like error", e.message);
    }
  }

  async function openChat(person) {
    if (!person?.uid || person.uid === user.uid) return;
    setChatPerson(person);
    setScreen("Chat");
    const id = chatId(user.uid, person.uid);
    const snap = await getDocs(query(
      collection(db, "chats", id, "messages"),
      orderBy("createdAt", "asc"),
      limit(100)
    ));
    setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  }

  async function sendMessage() {
    if (!clean(chatText) || !chatPerson) return;
    try {
      const id = chatId(user.uid, chatPerson.uid);
      await setDoc(doc(db, "chats", id), {
        members: [user.uid, chatPerson.uid],
        updatedAt: serverTimestamp()
      }, { merge: true });
      await addDoc(collection(db, "chats", id, "messages"), {
        senderUid: user.uid,
        text: clean(chatText),
        createdAt: serverTimestamp()
      });
      setChatText("");
      await openChat(chatPerson);
    } catch (e) {
      Alert.alert("Message error", e.message);
    }
  }

  async function getNearby() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        return Alert.alert("Location permission denied");
      }
      const pos = await Location.getCurrentPositionAsync({});
      // Coordinates are used only locally here; never published to publicProfiles.
      const snap = await getDocs(query(collection(db, "publicProfiles"), limit(100)));
      const rows = snap.docs.map(d => d.data()).filter(p =>
        p.uid !== user.uid && p.nearbyVisible !== false
      );
      setPeople(rows);
      Alert.alert("Nearby discovery", "People with nearby visibility enabled are shown. Secure radius matching needs backend geospatial support.");
    } catch (e) {
      Alert.alert("Location error", e.message);
    }
  }

  async function logout() {
    await signOut(auth);
    setScreen("Home");
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#1877F2" /></View>;
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.auth}>
          <Text style={styles.logo}>ApnaWorld</Text>
          <Text style={styles.subtitle}>Connect with people across India</Text>
          {mode === "register" && <>
            <Input value={name} onChangeText={setName} placeholder="Full name" />
            <Input value={city} onChangeText={setCity} placeholder="City" />
          </>}
          <Input value={email} onChangeText={setEmail} placeholder="Email address" />
          <Input value={password} onChangeText={setPassword} placeholder="Password" secure />
          <Button title={busy ? "Please wait..." : mode === "login" ? "Log In" : "Create Account"} onPress={mode === "login" ? login : register} />
          <Button secondary title={mode === "login" ? "Create new account" : "Already have an account? Log in"} onPress={() => setMode(mode === "login" ? "register" : "login")} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.headerLogo}>ApnaWorld</Text>
        <TouchableOpacity onPress={logout}><Text style={styles.link}>Log out</Text></TouchableOpacity>
      </View>

      <View style={styles.nav}>
        {["Home", "Discover", "Create", "Chat", "Profile"].map(x =>
          <TouchableOpacity key={x} onPress={() => setScreen(x)}>
            <Text style={[styles.navText, screen === x && styles.activeNav]}>{x}</Text>
          </TouchableOpacity>
        )}
      </View>

      {screen === "Home" && <ScrollView>
        <Text style={styles.sectionTitle}>Your Feed</Text>
        {posts.map(p => (
          <View key={p.id} style={styles.post}>
            <Text style={styles.postName}>{p.name || "ApnaWorld User"}</Text>
            <Text style={styles.postCaption}>{p.caption}</Text>
            <Button secondary title={`${(p.likes || []).length} Likes · Like`} onPress={() => likePost(p)} />
          </View>
        ))}
        {!posts.length && <Text style={styles.empty}>No posts yet. Create the first post!</Text>}
      </ScrollView>}

      {screen === "Discover" && <ScrollView>
        <Text style={styles.sectionTitle}>Discover People</Text>
        <Input value={search} onChangeText={setSearch} placeholder="Search name or city" />
        <Button title="Search across India" onPress={discoverPeople} />
        <Button secondary title="Nearby People" onPress={getNearby} />
        {people.map(p => <View key={p.uid} style={styles.person}>
          <View style={{ flex: 1 }}>
            <Text style={styles.postName}>{p.name || "ApnaWorld User"}</Text>
            <Text style={styles.muted}>{p.city || "India"}</Text>
          </View>
          <Button title={following.includes(p.uid) ? "Following" : "Follow"} onPress={() => followPerson(p)} />
          <Button secondary title="Chat" onPress={() => openChat(p)} />
        </View>)}
      </ScrollView>}

      {screen === "Create" && <View style={styles.form}>
        <Text style={styles.sectionTitle}>Create a Post</Text>
        <Input value={caption} onChangeText={setCaption} placeholder="What's on your mind?" />
        <Button title="Publish Post" onPress={createPost} />
      </View>}

      {screen === "Chat" && <View style={{ flex: 1 }}>
        {chatPerson ? <>
          <Text style={styles.sectionTitle}>Chat with {chatPerson.name}</Text>
          <ScrollView style={{ flex: 1 }}>
            {messages.map(m => <View key={m.id} style={styles.message}>
              <Text>{m.text}</Text>
            </View>)}
          </ScrollView>
          <Input value={chatText} onChangeText={setChatText} placeholder="Write a message" />
          <Button title="Send" onPress={sendMessage} />
        </> : <Text style={styles.empty}>Open a person's profile from Discover to start chatting.</Text>}
      </View>}

      {screen === "Profile" && <ScrollView style={styles.form}>
        <Text style={styles.sectionTitle}>My Profile</Text>
        <Input value={name} onChangeText={setName} placeholder="Name" />
        <Input value={city} onChangeText={setCity} placeholder="City" />
        <Input value={bio} onChangeText={setBio} placeholder="Bio" />
        <Button title="Save Profile" onPress={saveProfile} />
        <Text style={styles.muted}>Account: {profile?.email || user.email}</Text>
      </ScrollView>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  auth: { flex: 1, justifyContent: "center", padding: 24 },
  logo: { fontSize: 36, fontWeight: "900", color: "#1877F2", textAlign: "center" },
  subtitle: { textAlign: "center", color: "#667085", marginBottom: 30 },
  header: { height: 58, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerLogo: { fontSize: 24, fontWeight: "900", color: "#1877F2" },
  link: { color: "#1877F2", fontWeight: "700" },
  nav: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 14, borderBottomWidth: 1, borderColor: "#E9EDF3" },
  navText: { color: "#667085", fontWeight: "600" },
  activeNav: { color: "#1877F2" },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: "#172B4D", margin: 18 },
  input: { borderWidth: 1, borderColor: "#E0E5EC", borderRadius: 12, padding: 14, marginVertical: 7, color: "#172B4D", backgroundColor: "#FFFFFF" },
  button: { backgroundColor: "#1877F2", padding: 13, borderRadius: 12, alignItems: "center", marginVertical: 5 },
  secondary: { backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#D7E8FF" },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  post: { marginHorizontal: 14, marginBottom: 14, padding: 15, borderWidth: 1, borderColor: "#E8ECF2", borderRadius: 14 },
  postName: { fontWeight: "800", color: "#172B4D", fontSize: 16 },
  postCaption: { color: "#344054", marginVertical: 12, fontSize: 15 },
  person: { marginHorizontal: 14, padding: 12, borderBottomWidth: 1, borderColor: "#EAECF0", flexDirection: "row", alignItems: "center", gap: 8 },
  muted: { color: "#667085", marginTop: 5 },
  empty: { color: "#667085", textAlign: "center", padding: 25 },
  form: { padding: 16 },
  message: { alignSelf: "flex-start", backgroundColor: "#EFF6FF", padding: 12, borderRadius: 12, margin: 6, maxWidth: "85%" }
});
