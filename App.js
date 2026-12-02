import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, SafeAreaView
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";

import { initializeApp, getApps, getApp } from "firebase/app";
import {
  initializeAuth, getAuth, getReactNativePersistence,
  onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut
} from "firebase/auth";
import {
  getFirestore, collection, addDoc, doc, setDoc,
  getDoc, getDocs, updateDoc, query, orderBy,
  onSnapshot, where, serverTimestamp, arrayUnion,
  arrayRemove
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

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch {
  auth = getAuth(app);
}

const db = getFirestore(app);

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState("Home");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");

  const [postText, setPostText] = useState("");
  const [searchCity, setSearchCity] = useState("");
  const [people, setPeople] = useState([]);
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [clips, setClips] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [commentText, setCommentText] = useState("");
  const [commentPost, setCommentPost] = useState(null);

  const [selectedPerson, setSelectedPerson] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [messages, setMessages] = useState([]);

  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);
      if (currentUser) await loadProfile(currentUser.uid);
      else setProfile(null);
      setLoading(false);
    });
  }, []);

  async function loadProfile(uid) {
    try {
      const ref = doc(db, "publicProfiles", uid);
      const snap = await getDoc(ref);

      if (snap.exists()) {
        setProfile({ id: uid, ...snap.data() });
      } else {
        const data = {
          name: "ApnaWorld User",
          email: auth.currentUser?.email || "",
          city: "",
          followers: [],
          following: [],
          nearbyVisible: true,
          cityVisible: true,
          createdAt: serverTimestamp()
        };
        await setDoc(ref, data);
        setProfile({ id: uid, ...data });
      }
    } catch (e) {
      Alert.alert("Profile Error", e.message);
    }
  }

  useEffect(() => {
    if (!user) return;

    const unsubPosts = onSnapshot(
      query(collection(db, "posts"), orderBy("createdAt", "desc")),
      s => setPosts(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log(e.message)
    );

    const unsubStories = onSnapshot(
      query(collection(db, "stories"), orderBy("createdAt", "desc")),
      s => setStories(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log(e.message)
    );

    const unsubClips = onSnapshot(
      query(collection(db, "clips"), orderBy("createdAt", "desc")),
      s => setClips(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log(e.message)
    );

    const unsubNotifications = onSnapshot(
      query(
        collection(db, "notifications"),
        where("toUid", "==", user.uid),
        orderBy("createdAt", "desc")
      ),
      s => setNotifications(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log(e.message)
    );

    return () => {
      unsubPosts();
      unsubStories();
      unsubClips();
      unsubNotifications();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !selectedPerson) return;

    const chatId = [user.uid, selectedPerson.id].sort().join("_");
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "asc")
    );

    return onSnapshot(q, s => {
      setMessages(s.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, [user, selectedPerson]);

  async function register() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      return Alert.alert("માહિતી અધૂરી", "નામ, Email અને Password લખો.");
    }
    if (password.length < 6) {
      return Alert.alert("Password", "ઓછામાં ઓછા 6 અક્ષર રાખો.");
    }

    try {
      const result = await createUserWithEmailAndPassword(
        auth, email.trim(), password
      );

      const data = {
        name: name.trim(),
        email: email.trim(),
        city: city.trim(),
        followers: [],
        following: [],
        nearbyVisible: true,
        cityVisible: true,
        createdAt: serverTimestamp()
      };

      await setDoc(doc(db, "publicProfiles", result.user.uid), data);
      setProfile({ id: result.user.uid, ...data });
    } catch (e) {
      Alert.alert("Registration Error", e.message);
    }
  }

  async function login() {
    if (!email.trim() || !password.trim()) {
      return Alert.alert("માહિતી લખો", "Email અને Password લખો.");
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      Alert.alert("Login Error", e.message);
    }
  }

  async function logout() {
    await signOut(auth);
    setScreen("Home");
  }

  async function saveProfile() {
    try {
      const data = {
        name: name.trim(),
        city: city.trim(),
        updatedAt: serverTimestamp()
      };
      await updateDoc(doc(db, "publicProfiles", user.uid), data);
      setProfile({ ...profile, ...data });
      Alert.alert("સફળ", "Profile સેવ થઈ ગઈ.");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  }

  async function createContent(type) {
    if (!postText.trim()) {
      return Alert.alert("લખાણ લખો", "પહેલાં કંઈક લખો.");
    }

    const collectionName =
      type === "story" ? "stories" :
      type === "clip" ? "clips" : "posts";

    try {
      await addDoc(collection(db, collectionName), {
        uid: user.uid,
        userName: profile?.name || "ApnaWorld User",
        city: profile?.city || "",
        text: postText.trim(),
        type,
        likes: [],
        comments: [],
        createdAt: serverTimestamp()
      });

      setPostText("");
      setScreen(type === "clip" ? "ApnaClips" : "Home");
      Alert.alert("સફળ", "તમારું કન્ટેન્ટ શેર થયું.");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  }

  async function likePost(item, collectionName = "posts") {
    try {
      const liked = (item.likes || []).includes(user.uid);
      await updateDoc(doc(db, collectionName, item.id), {
        likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });

      if (!liked && item.uid !== user.uid) {
        await addDoc(collection(db, "notifications"), {
          toUid: item.uid,
          fromUid: user.uid,
          fromName: profile?.name || "User",
          type: "like",
          text: "તમારી પોસ્ટ Like કરી.",
          createdAt: serverTimestamp()
        });
      }
    } catch (e) {
      Alert.alert("Like Error", e.message);
    }
  }

  async function addComment() {
    if (!commentText.trim() || !commentPost) return;

    try {
      await updateDoc(doc(db, "posts", commentPost.id), {
        comments: arrayUnion({
          uid: user.uid,
          name: profile?.name || "User",
          text: commentText.trim(),
          time: new Date().toISOString()
        })
      });
      setCommentText("");
      setCommentPost(null);
    } catch (e) {
      Alert.alert("Comment Error", e.message);
    }
  }

  async function followPerson(person) {
    if (person.id === user.uid) return;

    try {
      const already = (profile?.following || []).includes(person.id);

      await updateDoc(doc(db, "publicProfiles", user.uid), {
        following: already
          ? arrayRemove(person.id)
          : arrayUnion(person.id)
      });

      await updateDoc(doc(db, "publicProfiles", person.id), {
        followers: already
          ? arrayRemove(user.uid)
          : arrayUnion(user.uid)
      });

      if (!already) {
        await addDoc(collection(db, "notifications"), {
          toUid: person.id,
          fromUid: user.uid,
          fromName: profile?.name || "User",
          type: "follow",
          text: "તમને Follow કર્યા છે.",
          createdAt: serverTimestamp()
        });
      }

      await loadProfile(user.uid);
      await searchPeople();
    } catch (e) {
      Alert.alert("Follow Error", e.message);
    }
  }

  async function searchPeople() {
    try {
      const snap = await getDocs(collection(db, "publicProfiles"));
      const list = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(p => p.id !== user.uid && p.cityVisible !== false)
        .filter(p => !searchCity.trim() ||
          (p.city || "").toLowerCase().includes(searchCity.toLowerCase()));

      setPeople(list);
      setScreen("Search");
    } catch (e) {
      Alert.alert("Search Error", e.message);
    }
  }

  async function updateMyLocation() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        return Alert.alert("Location", "Location permission આપો.");
      }

      const loc = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude
      };

      await updateDoc(doc(db, "publicProfiles", user.uid), coords);
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
      setProfile({ ...profile, ...coords });
      Alert.alert("સફળ", "તમારી Location સેવ થઈ.");
    } catch (e) {
      Alert.alert("Location Error", e.message);
    }
  }

  function distanceKm(a, b, c, d) {
    const rad = x => x * Math.PI / 180;
    const x = rad(c - a);
    const y = rad(d - b);
    const h = Math.sin(x / 2) ** 2 +
      Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(y / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  async function findNearby() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        return Alert.alert("Location", "Location permission આપો.");
      }

      const loc = await Location.getCurrentPositionAsync({});
      const snap = await getDocs(collection(db, "publicProfiles"));

      const list = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(p => p.id !== user.uid && p.nearbyVisible !== false)
        .filter(p => typeof p.latitude === "number" &&
          typeof p.longitude === "number")
        .map(p => ({
          ...p,
          distance: distanceKm(
            loc.coords.latitude, loc.coords.longitude,
            p.latitude, p.longitude
          )
        }))
        .filter(p => p.distance <= 100)
        .sort((a, b) => a.distance - b.distance);

      setPeople(list);
      setScreen("Nearby");
    } catch (e) {
      Alert.alert("Nearby Error", e.message);
    }
  }

  async function openChat(person) {
    setSelectedPerson(person);
    setMessages([]);
    setScreen("Chat");
  }

  async function sendMessage() {
    if (!messageText.trim() || !selectedPerson) return;

    try {
      const chatId = [user.uid, selectedPerson.id].sort().join("_");

      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: user.uid,
        receiverId: selectedPerson.id,
        text: messageText.trim(),
        createdAt: serverTimestamp()
      });

      setMessageText("");
    } catch (e) {
      Alert.alert("Message Error", e.message);
    }
  }

  async function changePrivacy(field) {
    try {
      const value = profile?.[field] === false;
      await updateDoc(doc(db, "publicProfiles", user.uid), {
        [field]: value
      });
      setProfile({ ...profile, [field]: value });
    } catch (e) {
      Alert.alert("Privacy Error", e.message);
    }
  }

  async function reportPerson(person) {
    try {
      await addDoc(collection(db, "reports"), {
        reporterUid: user.uid,
        reportedUid: person.id,
        createdAt: serverTimestamp(),
        status: "pending"
      });
      Alert.alert("Report", "રિપોર્ટ નોંધાયો.");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  }

  async function blockPerson(person) {
    try {
      await setDoc(doc(db, "blocks", `${user.uid}_${person.id}`), {
        blockerUid: user.uid,
        blockedUid: person.id,
        createdAt: serverTimestamp()
      });
      setPeople(old => old.filter(p => p.id !== person.id));
      Alert.alert("Blocked", "આ વ્યક્તિ Block થઈ.");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2457c5" />
        <Text>ApnaWorld Loading...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.auth}>
          <Text style={styles.logo}>ApnaWorld</Text>
          <Text style={styles.subtitle}>તમારી દુનિયા, તમારા મિત્રો</Text>
          <TextInput style={styles.input} placeholder="નામ"
            value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="શહેર"
            value={city} onChangeText={setCity} />
          <TextInput style={styles.input} placeholder="Email"
            value={email} onChangeText={setEmail}
            autoCapitalize="none" keyboardType="email-address" />
          <TextInput style={styles.input} placeholder="Password"
            value={password} onChangeText={setPassword}
            secureTextEntry />
          <Button title="Login" onPress={login} />
          <Button title="નવું Account બનાવો" onPress={register} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.headerLogo}>ApnaWorld</Text>
        <Text>{profile?.name || "User"}</Text>
      </View>

      <ScrollView style={styles.content}>
        {screen === "Home" && (
          <>
            <Text style={styles.heading}>Home Feed</Text>
            <Text style={styles.section}>Stories</Text>
            <ScrollView horizontal>
              <TouchableOpacity style={styles.story}
                onPress={() => setScreen("CreateStory")}>
                <Text style={styles.plus}>＋</Text>
                <Text>Your Story</Text>
              </TouchableOpacity>
              {stories.map(s => (
                <View style={styles.story} key={s.id}>
                  <Text style={styles.bold}>{s.userName}</Text>
                  <Text>{s.text}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.panel}>
              <Text style={styles.section}>Create Post</Text>
              <TextInput style={styles.input}
                placeholder="શું વિચારો છો?"
                value={postText} onChangeText={setPostText}
                multiline />
              <Button title="Post Share કરો"
                onPress={() => createContent("post")} />
            </View>

            {posts.map(p => (
              <Post key={p.id} item={p}
                onLike={() => likePost(p)}
                onComment={() => setCommentPost(p)}
                uid={user.uid} />
            ))}

            {commentPost && (
              <View style={styles.panel}>
                <Text style={styles.section}>Comments</Text>
                {(commentPost.comments || []).map((c, i) => (
                  <Text key={i}>{c.name}: {c.text}</Text>
                ))}
                <TextInput style={styles.input}
                  placeholder="Comment લખો"
                  value={commentText} onChangeText={setCommentText} />
                <Button title="મોકલો" onPress={addComment} />
                <Button title="બંધ કરો" onPress={() => setCommentPost(null)} />
              </View>
            )}
          </>
        )}

        {screen === "CreateStory" && (
          <View style={styles.panel}>
            <Text style={styles.heading}>Create Story</Text>
            <TextInput style={styles.input} placeholder="Story લખો"
              value={postText} onChangeText={setPostText} />
            <Button title="Story Share કરો"
              onPress={() => createContent("story")} />
          </View>
        )}

        {screen === "ApnaClips" && (
          <>
            <Text style={styles.heading}>ApnaClips</Text>
            <View style={styles.panel}>
              <Text>તમારા Clip વિશે લખો.</Text>
              <TextInput style={styles.input}
                placeholder="Clip નું વર્ણન"
                value={postText} onChangeText={setPostText} />
              <Button title="Clip Share કરો"
                onPress={() => createContent("clip")} />
              <Text style={styles.muted}>
                વાસ્તવિક વીડિયો અપલોડ માટે Storage સેટઅપ જરૂરી છે.
              </Text>
            </View>
            {clips.map(p => (
              <Post key={p.id} item={p}
                onLike={() => likePost(p, "clips")}
                onComment={() => Alert.alert("ApnaClips", "Comment માટે Posts વાપરો.")}
                uid={user.uid} />
            ))}
          </>
        )}

        {(screen === "Search" || screen === "Nearby") && (
          <>
            <Text style={styles.heading}>
              {screen === "Nearby" ? "Nearby People" : "City Search"}
            </Text>
            {screen === "Search" && (
              <>
                <TextInput style={styles.input}
                  placeholder="શહેરનું નામ"
                  value={searchCity} onChangeText={setSearchCity} />
                <Button title="Search" onPress={searchPeople} />
              </>
            )}
            {screen === "Nearby" &&
              <Button title="Nearby શોધો" onPress={findNearby} />}
            {people.map(p => (
              <Person key={p.id} person={p}
                following={(profile?.following || []).includes(p.id)}
                onFollow={() => followPerson(p)}
                onChat={() => openChat(p)}
                onReport={() => reportPerson(p)}
                onBlock={() => blockPerson(p)} />
            ))}
            {!people.length && <Text style={styles.muted}>કોઈ વ્યક્તિ મળી નથી.</Text>}
          </>
        )}

        {screen === "Chat" && selectedPerson && (
          <>
            <Text style={styles.heading}>Chat: {selectedPerson.name}</Text>
            <View style={styles.chatBox}>
              {messages.map(m => (
                <View key={m.id} style={[
                  styles.message,
                  m.senderId === user.uid ? styles.myMessage : styles.otherMessage
                ]}>
                  <Text>{m.text}</Text>
                </View>
              ))}
            </View>
            <TextInput style={styles.input}
              placeholder="Message લખો"
              value={messageText} onChangeText={setMessageText} />
            <Button title="મોકલો" onPress={sendMessage} />
            <Button title="પાછા જાઓ" onPress={() => setScreen("Search")} />
          </>
        )}

        {screen === "Notifications" && (
          <>
            <Text style={styles.heading}>Notifications</Text>
            {notifications.map(n => (
              <View key={n.id} style={styles.panel}>
                <Text style={styles.bold}>{n.fromName || "ApnaWorld"}</Text>
                <Text>{n.text}</Text>
              </View>
            ))}
            {!notifications.length && <Text>કોઈ Notification નથી.</Text>}
          </>
        )}

        {screen === "Profile" && (
          <View style={styles.panel}>
            <Text style={styles.heading}>My Profile</Text>
            <TextInput style={styles.input} placeholder="નામ"
              value={name} onChangeText={setName} />
            <TextInput style={styles.input} placeholder="શહેર"
              value={city} onChangeText={setCity} />
            <Text>Email: {user.email}</Text>
            <Text>Followers: {(profile?.followers || []).length}</Text>
            <Text>Following: {(profile?.following || []).length}</Text>
            <Button title="Profile સેવ કરો" onPress={saveProfile} />
            <Button title={`Nearby Visibility: ${profile?.nearbyVisible === false ? "OFF" : "ON"}`}
              onPress={() => changePrivacy("nearbyVisible")} />
            <Button title={`City Visibility: ${profile?.cityVisible === false ? "OFF" : "ON"}`}
              onPress={() => changePrivacy("cityVisible")} />
            <Button title="Location સેવ કરો" onPress={updateMyLocation} />
            <Button title="Logout" onPress={logout} />
          </View>
        )}
      </ScrollView>

      <View style={styles.nav}>
        <Nav title="Home" onPress={() => setScreen("Home")} />
        <Nav title="Nearby" onPress={findNearby} />
        <Nav title="Search" onPress={() => {
          setScreen("Search");
          searchPeople();
        }} />
        <Nav title="Clips" onPress={() => setScreen("ApnaClips")} />
        <Nav title="Alerts" onPress={() => setScreen("Notifications")} />
        <Nav title="Profile" onPress={() => {
          setName(profile?.name || "");
          setCity(profile?.city || "");
          setScreen("Profile");
        }} />
      </View>
    </SafeAreaView>
  );
}

function Button({ title, onPress }) {
  return (
    <TouchableOpacity style={styles.button} onPress={onPress}>
      <Text style={styles.buttonText}>{title}</Text>
    </TouchableOpacity>
  );
}

function Nav({ title, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.navItem}>
      <Text style={styles.navText}>{title}</Text>
    </TouchableOpacity>
  );
}

function Post({ item, onLike, onComment, uid }) {
  const liked = (item.likes || []).includes(uid);
  return (
    <View style={styles.post}>
      <Text style={styles.bold}>{item.userName || "ApnaWorld User"}</Text>
      <Text style={styles.muted}>{item.city || ""}</Text>
      <Text style={styles.postText}>{item.text}</Text>
      <View style={styles.actions}>
        <TouchableOpacity onPress={onLike}>
          <Text>{liked ? "❤️ Liked" : "♡ Like"} ({(item.likes || []).length})</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onComment}>
          <Text>Comment ({(item.comments || []).length})</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Person({ person, following, onFollow, onChat, onReport, onBlock }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.bold}>{person.name || "ApnaWorld User"}</Text>
      <Text>{person.city || "શહેર આપેલું નથી"}</Text>
      {typeof person.distance === "number" &&
        <Text>{person.distance.toFixed(1)} km દૂર</Text>}
      <Button title={following ? "Unfollow" : "Follow"} onPress={onFollow} />
      <Button title="Chat" onPress={onChat} />
      <View style={styles.actions}>
        <TouchableOpacity onPress={onReport}>
          <Text style={styles.danger}>Report</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onBlock}>
          <Text style={styles.danger}>Block</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f5fa" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  auth: { flexGrow: 1, justifyContent: "center", padding: 22 },
  logo: { fontSize: 34, fontWeight: "bold", color: "#2457c5", textAlign: "center" },
  subtitle: { textAlign: "center", marginBottom: 25, color: "#666" },
  header: { padding: 14, backgroundColor: "#fff", flexDirection: "row", justifyContent: "space-between" },
  headerLogo: { fontSize: 22, fontWeight: "bold", color: "#2457c5" },
  content: { flex: 1, padding: 12 },
  heading: { fontSize: 23, fontWeight: "bold", marginBottom: 12, color: "#18233a" },
  section: { fontSize: 17, fontWeight: "bold", marginBottom: 8 },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#dce1eb", borderRadius: 9, padding: 12, marginVertical: 7, color: "#111" },
  button: { backgroundColor: "#2457c5", padding: 12, borderRadius: 9, marginVertical: 5, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "bold" },
  panel: { backgroundColor: "#fff", padding: 13, borderRadius: 12, marginVertical: 8 },
  story: { width: 100, minHeight: 100, backgroundColor: "#fff", borderRadius: 12, marginRight: 9, padding: 10, justifyContent: "center", alignItems: "center" },
  plus: { fontSize: 28, color: "#2457c5" },
  post: { backgroundColor: "#fff", padding: 14, borderRadius: 12, marginVertical: 8 },
  postText: { fontSize: 16, marginVertical: 13, color: "#222" },
  actions: { flexDirection: "row", justifyContent: "space-around", paddingTop: 10, borderTopWidth: 1, borderColor: "#eee" },
  bold: { fontWeight: "bold", fontSize: 16, color: "#222" },
  muted: { color: "#777", fontSize: 12, marginTop: 4 },
  nav: { flexDirection: "row", justifyContent: "space-around", backgroundColor: "#fff", borderTopWidth: 1, borderColor: "#ddd", paddingVertical: 10 },
  navItem: { paddingHorizontal: 2 },
  navText: { fontSize: 10, color: "#2457c5", fontWeight: "bold" },
  chatBox: { minHeight: 180, backgroundColor: "#fff", borderRadius: 10, padding: 10 },
  message: { padding: 10, borderRadius: 10, marginVertical: 4, maxWidth: "85%" },
  myMessage: { backgroundColor: "#dce8ff", alignSelf: "flex-end" },
  otherMessage: { backgroundColor: "#eee", alignSelf: "flex-start" },
  danger: { color: "#c62828", fontWeight: "bold" }
});
