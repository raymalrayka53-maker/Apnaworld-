import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Alert, ActivityIndicator, SafeAreaView, Image, Share, Platform
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import * as Location from "expo-location";
import {
  initializeApp, getApps
} from "firebase/app";
import {
  initializeAuth, getAuth, getReactNativePersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getFirestore, collection, doc, setDoc, getDoc, addDoc,
  updateDoc, deleteDoc, onSnapshot, query, orderBy, where,
  serverTimestamp, arrayUnion, arrayRemove
} from "firebase/firestore";
import {
  getStorage, ref, uploadBytes, getDownloadURL
} from "firebase/storage";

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
const storage = getStorage(app);

const C = {
  primary: "#6750A4",
  dark: "#211A2C",
  background: "#F7F5FA",
  white: "#FFFFFF",
  grey: "#77717F",
  border: "#E6E0EC",
  red: "#E53935"
};

function Button({ title, onPress, secondary = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.button, secondary && styles.secondaryButton]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function Field({ value, onChangeText, placeholder, secureTextEntry = false }) {
  return (
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#999"
      secureTextEntry={secureTextEntry}
      autoCapitalize="none"
    />
  );
}

function Media({ item }) {
  const player = useVideoPlayer(
    item?.mediaType === "video" ? item.mediaUrl : null,
    p => { p.loop = true; }
  );

  if (!item?.mediaUrl) return null;

  if (item.mediaType === "video") {
    return (
      <VideoView
        player={player}
        style={styles.media}
        nativeControls
        contentFit="contain"
      />
    );
  }

  return (
    <Image
      source={{ uri: item.mediaUrl }}
      style={styles.media}
      resizeMode="cover"
    />
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState("Home");
  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [clips, setClips] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [people, setPeople] = useState([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [caption, setCaption] = useState("");
  const [searchText, setSearchText] = useState("");
  const [chatText, setChatText] = useState("");
  const [chatUser, setChatUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [privacy, setPrivacy] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [contentType, setContentType] = useState("post");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);
      if (currentUser) {
        await loadProfile(currentUser.uid);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;

    const postQuery = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc")
    );
    const unsubPosts = onSnapshot(postQuery, snap => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, console.log);

    const storyQuery = query(
      collection(db, "stories"),
      orderBy("createdAt", "desc")
    );
    const unsubStories = onSnapshot(storyQuery, snap => {
      setStories(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, console.log);

    const clipQuery = query(
      collection(db, "clips"),
      orderBy("createdAt", "desc")
    );
    const unsubClips = onSnapshot(clipQuery, snap => {
      setClips(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, console.log);

    const noticeQuery = query(
      collection(db, "notifications", user.uid, "items"),
      orderBy("createdAt", "desc")
    );
    const unsubNotices = onSnapshot(noticeQuery, snap => {
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, console.log);

    return () => {
      unsubPosts();
      unsubStories();
      unsubClips();
      unsubNotices();
    };
  }, [user]);

  async function loadProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      setProfile(snap.data());
      setName(snap.data().name || "");
      setCity(snap.data().city || "");
      setPrivacy(snap.data().privateAccount !== false);
    } else {
      const newProfile = {
        uid,
        name: "",
        email: auth.currentUser?.email || "",
        city: "",
        bio: "",
        followers: [],
        following: [],
        savedPosts: [],
        privateAccount: true,
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, "users", uid), newProfile);
      setProfile(newProfile);
    }
  }

  async function register() {
    if (!name.trim() || !email.trim() || password.length < 6) {
      return Alert.alert("માહિતી", "નામ, ઈમેઇલ અને ઓછામાં ઓછા 6 અક્ષરનો પાસવર્ડ લખો.");
    }
    try {
      setBusy(true);
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const newProfile = {
        uid: result.user.uid,
        name: name.trim(),
        email: email.trim(),
        city: city.trim(),
        bio: "",
        followers: [],
        following: [],
        savedPosts: [],
        privateAccount: true,
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, "users", result.user.uid), newProfile);
      setProfile(newProfile);
    } catch (e) {
      Alert.alert("નોંધણીમાં ભૂલ", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    try {
      setBusy(true);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      Alert.alert("લોગિનમાં ભૂલ", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await signOut(auth);
    setScreen("Home");
  }

  async function chooseMedia(type = "post") {
    setContentType(type);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert("પરવાનગી જરૂરી", "ફોટો અને વીડિયો પસંદ કરવાની પરવાનગી આપો.");
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsEditing: true,
      quality: 0.8,
      videoMaxDuration: 90
    });

    if (!result.canceled && result.assets?.length) {
      setSelectedMedia(result.assets[0]);
      setScreen("Create");
    }
  }

  async function uploadMedia(asset) {
    if (!asset?.uri) return null;

    const response = await fetch(asset.uri);
    const blob = await response.blob();
    const extension = asset.type === "video" ? "mp4" : "jpg";
    const path = `uploads/${user.uid}/${Date.now()}.${extension}`;
    const storageRef = ref(storage, path);

    await uploadBytes(storageRef, blob);
    const url = await getDownloadURL(storageRef);

    return {
      mediaUrl: url,
      mediaType: asset.type === "video" ? "video" : "image"
    };
  }

  async function createContent() {
    if (!caption.trim() && !selectedMedia) {
      return Alert.alert("કંઈક લખો", "પોસ્ટ માટે લખાણ અથવા ફોટો/વીડિયો પસંદ કરો.");
    }

    try {
      setBusy(true);
      let media = {};
      if (selectedMedia) media = await uploadMedia(selectedMedia);

      const item = {
        uid: user.uid,
        userName: profile?.name || name || "User",
        caption: caption.trim(),
        ...media,
        likes: [],
        comments: [],
        savedBy: [],
        createdAt: serverTimestamp()
      };

      const target = contentType === "story" ? "stories" :
        contentType === "clip" ? "clips" : "posts";

      await addDoc(collection(db, target), item);
      setCaption("");
      setSelectedMedia(null);
      setScreen(contentType === "clip" ? "ApnaClips" : "Home");
      Alert.alert("સફળ", "તમારું કન્ટેન્ટ અપલોડ થયું.");
    } catch (e) {
      Alert.alert("અપલોડમાં ભૂલ", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleLike(item, type = "posts") {
    const liked = (item.likes || []).includes(user.uid);
    await updateDoc(doc(db, type, item.id), {
      likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
    });
  }

  async function addComment(item, type = "posts") {
    const comment = await new Promise(resolve => {
      Alert.prompt?.("કોમેન્ટ લખો", "", resolve);
      if (!Alert.prompt) resolve(null);
    });
    if (!comment?.trim()) return;

    await updateDoc(doc(db, type, item.id), {
      comments: arrayUnion({
        uid: user.uid,
        name: profile?.name || "User",
        text: comment.trim(),
        createdAt: Date.now()
      })
    });
  }

  async function toggleSave(item) {
    const saved = (profile?.savedPosts || []).includes(item.id);
    const update = saved ? arrayRemove(item.id) : arrayUnion(item.id);

    await updateDoc(doc(db, "users", user.uid), {
      savedPosts: update
    });
    await loadProfile(user.uid);
  }

  async function sharePost(item) {
    try {
      await Share.share({
        message: `${item.caption || "ApnaWorld post"}\n${item.mediaUrl || ""}`
      });
    } catch (e) {
      console.log(e);
    }
  }

  async function followPerson(person) {
    if (person.uid === user.uid) return;

    const following = profile?.following || [];
    const isFollowing = following.includes(person.uid);

    await updateDoc(doc(db, "users", user.uid), {
      following: isFollowing
        ? arrayRemove(person.uid)
        : arrayUnion(person.uid)
    });

    await updateDoc(doc(db, "users", person.uid), {
      followers: isFollowing
        ? arrayRemove(user.uid)
        : arrayUnion(user.uid)
    });

    await loadProfile(user.uid);
  }

  async function searchPeople() {
    if (!searchText.trim()) return;
    try {
      const snap = await getDoc(doc(db, "users", searchText.trim()));
      if (snap.exists()) {
        setPeople([{ uid: snap.id, ...snap.data() }]);
        return;
      }

      const all = await new Promise(resolve => {
        const unsub = onSnapshot(collection(db, "users"), s => {
          unsub();
          resolve(s.docs.map(d => ({ uid: d.id, ...d.data() })));
        });
      });

      const filtered = all.filter(p =>
        (p.name || "").toLowerCase().includes(searchText.toLowerCase()) ||
        (p.city || "").toLowerCase().includes(searchText.toLowerCase())
      );
      setPeople(filtered);
    } catch (e) {
      Alert.alert("શોધમાં ભૂલ", e.message);
    }
  }

  async function findNearby() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        return Alert.alert("પરવાનગી જરૂરી", "નજીકના લોકો શોધવા Location પરવાનગી આપો.");
      }

      const position = await Location.getCurrentPositionAsync({});
      const myLat = position.coords.latitude;
      const myLon = position.coords.longitude;

      await updateDoc(doc(db, "users", user.uid), {
        latitude: myLat,
        longitude: myLon
      });

      const snap = await getDoc(doc(db, "users", user.uid));
      setProfile(snap.data());

      const allSnap = await new Promise(resolve => {
        const unsub = onSnapshot(collection(db, "users"), s => {
          unsub();
          resolve(s);
        });
      });

      const distance = (lat1, lon1, lat2, lon2) => {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) ** 2 +
          Math.cos(lat1 * Math.PI / 180) *
          Math.cos(lat2 * Math.PI / 180) *
          Math.sin(dLon / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      };

      const nearby = allSnap.docs
        .map(d => ({ uid: d.id, ...d.data() }))
        .filter(p => p.uid !== user.uid && p.latitude && p.longitude)
        .map(p => ({
          ...p,
          distance: distance(myLat, myLon, p.latitude, p.longitude)
        }))
        .filter(p => p.distance <= 100)
        .sort((a, b) => a.distance - b.distance);

      setPeople(nearby);
      setScreen("People");
    } catch (e) {
      Alert.alert("ભૂલ", e.message);
    }
  }

  async function sendMessage() {
    if (!chatText.trim() || !chatUser) return;

    const chatId = [user.uid, chatUser.uid].sort().join("_");
    await addDoc(collection(db, "chats", chatId, "messages"), {
      senderId: user.uid,
      receiverId: chatUser.uid,
      text: chatText.trim(),
      createdAt: serverTimestamp()
    });
    setChatText("");
  }

  function openChat(person) {
    setChatUser(person);
    setScreen("Chat");
  }

  useEffect(() => {
    if (!user || !chatUser) return;

    const chatId = [user.uid, chatUser.uid].sort().join("_");
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "asc")
    );

    const unsub = onSnapshot(q, snap => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, console.log);

    return unsub;
  }, [user, chatUser]);

  async function saveProfile() {
    try {
      await updateDoc(doc(db, "users", user.uid), {
        name: name.trim(),
        city: city.trim(),
        privateAccount: privacy
      });
      await loadProfile(user.uid);
      Alert.alert("સફળ", "તમારી પ્રોફાઇલ અપડેટ થઈ.");
    } catch (e) {
      Alert.alert("ભૂલ", e.message);
    }
  }

  async function reportUser(person) {
    await addDoc(collection(db, "reports"), {
      reporterId: user.uid,
      reportedUserId: person.uid,
      createdAt: serverTimestamp(),
      status: "pending"
    });
    Alert.alert("રિપોર્ટ", "તમારો રિપોર્ટ મોકલાયો.");
  }

  async function blockUser(person) {
    await setDoc(doc(db, "blocks", `${user.uid}_${person.uid}`), {
      blockerId: user.uid,
      blockedId: person.uid,
      createdAt: serverTimestamp()
    });
    Alert.alert("બ્લોક", "યુઝર બ્લોક થયો.");
  }

  function Header({ title }) {
    return (
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
    );
  }

  function PostCard({ item, type = "posts" }) {
    const liked = (item.likes || []).includes(user.uid);
    const saved = (profile?.savedPosts || []).includes(item.id);

    return (
      <View style={styles.card}>
        <Text style={styles.postUser}>{item.userName || "ApnaWorld User"}</Text>
        {item.caption ? <Text style={styles.caption}>{item.caption}</Text> : null}
        <Media item={item} />
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => toggleLike(item, type)}>
            <Text style={styles.actionText}>{liked ? "❤️" : "🤍"} {(item.likes || []).length}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => addComment(item, type)}>
            <Text style={styles.actionText}>💬 {(item.comments || []).length}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => toggleSave(item)}>
            <Text style={styles.actionText}>{saved ? "🔖" : "📑"}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => sharePost(item)}>
            <Text style={styles.actionText}>↗️</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function PersonCard({ person }) {
    const following = (profile?.following || []).includes(person.uid);

    return (
      <View style={styles.personCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.postUser}>{person.name || "ApnaWorld User"}</Text>
          <Text style={styles.muted}>{person.city || "India"}</Text>
          {person.distance !== undefined &&
            <Text style={styles.muted}>{person.distance.toFixed(1)} km દૂર</Text>}
        </View>
        <Button
          title={following ? "Following" : "Follow"}
          onPress={() => followPerson(person)}
          secondary={following}
        />
        <TouchableOpacity onPress={() => openChat(person)}>
          <Text style={styles.actionText}>💬</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => reportUser(person)}>
          <Text style={styles.actionText}>🚩</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => blockUser(person)}>
          <Text style={styles.actionText}>🚫</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text>ApnaWorld શરૂ થઈ રહ્યું છે...</Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.authScreen}>
        <Text style={styles.logo}>ApnaWorld</Text>
        <Text style={styles.tagline}>તમારી દુનિયા, તમારા મિત્રો</Text>
        <Field value={name} onChangeText={setName} placeholder="તમારું નામ" />
        <Field value={email} onChangeText={setEmail} placeholder="Email" />
        <Field value={password} onChangeText={setPassword} placeholder="Password (6+)" secureTextEntry />
        <Field value={city} onChangeText={setCity} placeholder="શહેર" />
        <Button title={busy ? "થોભો..." : "નવું એકાઉન્ટ બનાવો"} onPress={register} />
        <Button title="લોગિન કરો" onPress={login} secondary />
        {busy && <ActivityIndicator color={C.primary} />}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header title="ApnaWorld" />

      {screen === "Home" && (
        <ScrollView>
          <View style={styles.storyRow}>
            <TouchableOpacity onPress={() => chooseMedia("story")} style={styles.storyAdd}>
              <Text style={styles.storyEmoji}>＋</Text>
              <Text>તમારી Story</Text>
            </TouchableOpacity>
            {stories.map(s => (
              <TouchableOpacity key={s.id} style={styles.storyAdd}>
                {s.mediaUrl
                  ? <Image source={{ uri: s.mediaUrl }} style={styles.storyImage} />
                  : <Text style={styles.storyEmoji}>🌟</Text>}
                <Text numberOfLines={1}>{s.userName}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.createRow}>
            <Button title="＋ પોસ્ટ" onPress={() => chooseMedia("post")} />
            <Button title="＋ ApnaClips" onPress={() => chooseMedia("clip")} secondary />
          </View>

          {posts.map(item => <PostCard key={item.id} item={item} />)}
          {!posts.length && <Text style={styles.empty}>હજુ કોઈ પોસ્ટ નથી. પહેલી પોસ્ટ કરો!</Text>}
        </ScrollView>
      )}

      {screen === "Create" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>
            {contentType === "clip" ? "નવો ApnaClip" :
              contentType === "story" ? "નવી Story" : "નવી પોસ્ટ"}
          </Text>
          {selectedMedia && (
            <View>
              {selectedMedia.type === "video"
                ? <Text style={styles.muted}>વીડિયો પસંદ કર્યો છે</Text>
                : <Image source={{ uri: selectedMedia.uri }} style={styles.media} />}
            </View>
          )}
          <TextInput
            style={[styles.input, styles.multiline]}
            value={caption}
            onChangeText={setCaption}
            placeholder="શું વિચારો છો?"
            multiline
          />
          <Button title="બીજો ફોટો/વીડિયો પસંદ કરો" onPress={() => chooseMedia(contentType)} secondary />
          <Button title={busy ? "અપલોડ થઈ રહ્યું છે..." : "શેર કરો"} onPress={createContent} />
          {busy && <ActivityIndicator color={C.primary} />}
        </ScrollView>
      )}

      {screen === "ApnaClips" && (
        <ScrollView>
          <Button title="＋ નવો ApnaClip બનાવો" onPress={() => chooseMedia("clip")} />
          {clips.map(item => <PostCard key={item.id} item={item} type="clips" />)}
          {!clips.length && <Text style={styles.empty}>હજુ કોઈ ApnaClips નથી.</Text>}
        </ScrollView>
      )}

      {screen === "People" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>લોકો શોધો</Text>
          <Field value={searchText} onChangeText={setSearchText} placeholder="નામ અથવા શહેર લખો" />
          <Button title="શોધો" onPress={searchPeople} />
          <Button title="મારી નજીકના લોકો શોધો" onPress={findNearby} secondary />
          {people.map(p => <PersonCard key={p.uid} person={p} />)}
          {!people.length && <Text style={styles.empty}>લોકો શોધવા માટે ઉપર લખો.</Text>}
        </ScrollView>
      )}

      {screen === "Chat" && (
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{chatUser?.name || "Chat"}</Text>
          <ScrollView style={styles.chatList}>
            {messages.map(m => (
              <View
                key={m.id}
                style={[
                  styles.message,
                  m.senderId === user.uid ? styles.myMessage : styles.otherMessage
                ]}
              >
                <Text>{m.text}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.chatInputRow}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              value={chatText}
              onChangeText={setChatText}
              placeholder="મેસેજ લખો..."
            />
            <Button title="મોકલો" onPress={sendMessage} />
          </View>
        </View>
      )}

      {screen === "Notifications" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          {notifications.map(n => (
            <View key={n.id} style={styles.card}>
              <Text>{n.message || "નવી સૂચના"}</Text>
            </View>
          ))}
          {!notifications.length && <Text style={styles.empty}>હજુ કોઈ સૂચના નથી.</Text>}
        </ScrollView>
      )}

      {screen === "Profile" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>તમારી પ્રોફાઇલ</Text>
          <Text style={styles.logoSmall}>ApnaWorld</Text>
          <Field value={name} onChangeText={setName} placeholder="નામ" />
          <Field value={city} onChangeText={setCity} placeholder="શહેર" />
          <Text style={styles.muted}>Email: {user.email}</Text>
          <Text style={styles.muted}>મારા મિત્રો: {(profile?.followers || []).length}</Text>
          <Text style={styles.muted}>હું જોડાયો છું: {(profile?.following || []).length}</Text>
          <TouchableOpacity
            style={styles.privacyRow}
            onPress={() => setPrivacy(!privacy)}
          >
            <Text>Private Account</Text>
            <Text>{privacy ? "🔒 ON" : "🌐 OFF"}</Text>
          </TouchableOpacity>
          <Button title="પ્રોફાઇલ સાચવો" onPress={saveProfile} />
          <Text style={styles.sectionTitle}>મારી પોસ્ટ્સ</Text>
          {posts.filter(p => p.uid === user.uid).map(item =>
            <PostCard key={item.id} item={item} />
          )}
          <Button title="લોગઆઉટ" onPress={logout} secondary />
        </ScrollView>
      )}

      <View style={styles.nav}>
        {[
          ["Home", "🏠"],
          ["ApnaClips", "🎬"],
          ["People", "🔎"],
          ["Notifications", "🔔"],
          ["Profile", "👤"]
        ].map(([s, icon]) => (
          <TouchableOpacity
            key={s}
            style={styles.navItem}
            onPress={() => setScreen(s)}
          >
            <Text style={{ fontSize: 20 }}>{icon}</Text>
            <Text style={[styles.navText, screen === s && styles.activeNav]}>
              {s}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background
  },
  authScreen: {
    flex: 1,
    justifyContent: "center",
    padding: 22,
    backgroundColor: C.background
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },
  header: {
    padding: 16,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderColor: C.border
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: C.primary
  },
  logo: {
    fontSize: 36,
    fontWeight: "bold",
    color: C.primary,
    textAlign: "center"
  },
  logoSmall: {
    fontSize: 24,
    fontWeight: "bold",
    color: C.primary,
    marginBottom: 15
  },
  tagline: {
    textAlign: "center",
    color: C.grey,
    marginBottom: 25
  },
  input: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 13,
    marginBottom: 12,
    color: C.dark
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: "top",
    marginTop: 15
  },
  button: {
    backgroundColor: C.primary,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 5
  },
  secondaryButton: {
    backgroundColor: "#EDE7F6"
  },
  buttonText: {
    color: C.white,
    fontWeight: "bold"
  },
  secondaryText: {
    color: C.primary
  },
  page: {
    padding: 14
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: C.dark,
    marginVertical: 12
  },
  card: {
    backgroundColor: C.white,
    borderRadius: 14,
    margin: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border
  },
  postUser: {
    fontWeight: "bold",
    fontSize: 16,
    color: C.dark,
    marginBottom: 8
  },
  caption: {
    color: C.dark,
    marginBottom: 10,
    fontSize: 15
  },
  media: {
    width: "100%",
    height: 280,
    backgroundColor: "#EEE",
    borderRadius: 10,
    marginVertical: 8
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 12
  },
  actionText: {
    fontSize: 15,
    padding: 5,
    color: C.dark
  },
  storyRow: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: C.white
  },
  storyAdd: {
    width: 75,
    alignItems: "center",
    marginRight: 10
  },
  storyEmoji: {
    fontSize: 30,
    color: C.primary,
    marginBottom: 5
  },
  storyImage: {
    width: 55,
    height: 55,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: C.primary
  },
  createRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 8
  },
  empty: {
    textAlign: "center",
    color: C.grey,
    padding: 25
  },
  personCard: {
    backgroundColor: C.white,
    borderRadius: 12,
    padding: 12,
    marginVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 7
  },
  muted: {
    color: C.grey,
    marginVertical: 3
  },
  chatList: {
    flex: 1,
    padding: 12
  },
  message: {
    padding: 12,
    borderRadius: 12,
    marginVertical: 5,
    maxWidth: "80%"
  },
  myMessage: {
    backgroundColor: "#E5DDF5",
    alignSelf: "flex-end"
  },
  otherMessage: {
    backgroundColor: C.white,
    alignSelf: "flex-start"
  },
  chatInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
    backgroundColor: C.white
  },
  privacyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 15,
    backgroundColor: C.white,
    borderRadius: 10,
    marginVertical: 12
  },
  nav: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: C.white,
    borderTopWidth: 1,
    borderColor: C.border,
    paddingVertical: 7
  },
  navItem: {
    alignItems: "center",
    flex: 1
  },
  navText: {
    fontSize: 10,
    color: C.grey,
    marginTop: 3
  },
  activeNav: {
    color: C.primary,
    fontWeight: "bold"
  }
});
