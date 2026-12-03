
import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, SafeAreaView,
  Image, FlatList, StatusBar, Share, KeyboardAvoidingView,
  Platform
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { initializeApp, getApps } from "firebase/app";
import {
  initializeAuth, getAuth, getReactNativePersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "firebase/auth";
import {
  getFirestore, collection, doc, setDoc, getDoc, getDocs,
  addDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy,
  where, limit, serverTimestamp, arrayUnion, arrayRemove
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

const CLOUDINARY_CLOUD_NAME = "a6hmrkzx";
const CLOUDINARY_UPLOAD_PRESET = "apnaworld_upload";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (e) {
  auth = getAuth(app);
}

const db = getFirestore(app);
const clean = v => String(v || "").trim();
const chatIdFor = (a, b) => [a, b].sort().join("_");

function Btn({ title, onPress, light, disabled }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[s.btn, light && s.lightBtn, disabled && { opacity: 0.5 }]}
    >
      <Text style={[s.btnText, light && { color: "#1877F2" }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function Field({ value, onChangeText, placeholder, secure, multiline }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#98A2B3"
      secureTextEntry={secure}
      multiline={multiline}
      autoCapitalize="none"
      style={[s.input, multiline && { height: 90, textAlignVertical: "top" }]}
    />
  );
}

function ClipVideo({ url }) {
  const player = useVideoPlayer(url, p => {
    p.loop = true;
    p.play();
  });
  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: 420, backgroundColor: "#111" }}
      contentFit="cover"
      nativeControls
    />
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [screen, setScreen] = useState("Home");
  const [authMode, setAuthMode] = useState("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [searchText, setSearchText] = useState("");
  const [caption, setCaption] = useState("");
  const [chatText, setChatText] = useState("");
  const [commentText, setCommentText] = useState("");

  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [clips, setClips] = useState([]);
  const [people, setPeople] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [following, setFollowing] = useState([]);
  const [chatList, setChatList] = useState([]);
  const [messages, setMessages] = useState([]);

  const [selectedMedia, setSelectedMedia] = useState(null);
  const [contentType, setContentType] = useState("posts");
  const [chatUser, setChatUser] = useState(null);
  const [commentItem, setCommentItem] = useState(null);
  const [viewProfile, setViewProfile] = useState(null);

  async function loadProfile(uid) {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    let data;

    if (snap.exists()) {
      data = snap.data();
    } else {
      data = {
        uid,
        name: "",
        email: auth.currentUser?.email || "",
        city: "",
        bio: "",
        photoUrl: "",
        createdAt: serverTimestamp()
      };
      await setDoc(ref, data);
    }

    setProfile(data);
    setName(data.name || "");
    setCity(data.city || "");
    setBio(data.bio || "");

    await setDoc(doc(db, "publicProfiles", uid), {
      uid,
      name: data.name || "",
      city: data.city || "",
      bio: data.bio || "",
      photoUrl: data.photoUrl || "",
      updatedAt: serverTimestamp()
    }, { merge: true });
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async current => {
      setUser(current);
      if (current) {
        try {
          await loadProfile(current.uid);
        } catch (e) {
          Alert.alert("Profile error", e.message);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubs = [];

    const listenFeed = (name, setter) => {
      const q = query(
        collection(db, name),
        orderBy("createdAt", "desc"),
        limit(100)
      );
      unsubs.push(onSnapshot(q, snap => {
        setter(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      }, e => console.log(name, e.message)));
    };

    listenFeed("posts", setPosts);
    listenFeed("stories", setStories);
    listenFeed("clips", setClips);

    unsubs.push(onSnapshot(
      query(
        collection(db, "notifications", user.uid, "items"),
        orderBy("createdAt", "desc"),
        limit(50)
      ),
      snap => setNotifications(
        snap.docs.map(d => ({ id: d.id, ...d.data() }))
      )
    ));

    unsubs.push(onSnapshot(
      query(collection(db, "follows"), where("followerUid", "==", user.uid)),
      snap => setFollowing(snap.docs.map(d => d.data().followingUid))
    ));

    unsubs.push(onSnapshot(
      query(
        collection(db, "chats"),
        where("members", "array-contains", user.uid),
        orderBy("updatedAt", "desc"),
        limit(50)
      ),
      async snap => {
        const rows = await Promise.all(snap.docs.map(async d => {
          const data = d.data();
          const otherUid = (data.members || []).find(x => x !== user.uid);
          const otherSnap = otherUid
            ? await getDoc(doc(db, "publicProfiles", otherUid))
            : null;
          return {
            id: d.id,
            ...data,
            otherUid,
            other: otherSnap?.exists()
              ? otherSnap.data()
              : { uid: otherUid, name: "ApnaWorld User" }
          };
        }));
        setChatList(rows);
      },
      e => console.log("Chat list", e.message)
    ));

    return () => unsubs.forEach(fn => fn());
  }, [user]);

  useEffect(() => {
    if (!user || !chatUser) {
      setMessages([]);
      return;
    }

    const id = chatIdFor(user.uid, chatUser.uid);
    const q = query(
      collection(db, "chats", id, "messages"),
      orderBy("createdAt", "asc"),
      limit(200)
    );

    return onSnapshot(q, snap => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, e => Alert.alert("Chat error", e.message));
  }, [user, chatUser]);

  async function register() {
    if (!clean(name) || !clean(email) || password.length < 6) {
      return Alert.alert(
        "Missing details",
        "Enter your name, email and a password with at least 6 characters."
      );
    }
    try {
      setBusy(true);
      const result = await createUserWithEmailAndPassword(
        auth, clean(email), password
      );
      const data = {
        uid: result.user.uid,
        name: clean(name),
        email: clean(email),
        city: clean(city),
        bio: "",
        photoUrl: "",
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, "users", result.user.uid), data);
      await setDoc(doc(db, "publicProfiles", result.user.uid), data);
      setProfile(data);
    } catch (e) {
      Alert.alert("Registration error", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    try {
      setBusy(true);
      await signInWithEmailAndPassword(auth, clean(email), password);
    } catch (e) {
      Alert.alert("Login error", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await signOut(auth);
    setScreen("Home");
  }

  async function saveProfile() {
    if (!clean(name)) {
      return Alert.alert("Name required", "Please enter your name.");
    }
    try {
      setBusy(true);
      const data = {
        name: clean(name),
        city: clean(city),
        bio: clean(bio),
        updatedAt: serverTimestamp()
      };
      await updateDoc(doc(db, "users", user.uid), data);
      await setDoc(doc(db, "publicProfiles", user.uid), {
        uid: user.uid,
        ...data
      }, { merge: true });
      await loadProfile(user.uid);
      Alert.alert("Saved", "Your profile has been updated.");
      setScreen("Profile");
    } catch (e) {
      Alert.alert("Profile error", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function pickMedia(type) {
    setContentType(type);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert("Permission required", "Allow photo and video access.");
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsEditing: type !== "clips",
      quality: 0.85,
      videoMaxDuration: type === "clips" ? 180 : 90
    });
    if (!result.canceled && result.assets?.[0]) {
      setSelectedMedia(result.assets[0]);
      setScreen("Create");
    }
  }

  async function uploadMedia(asset) {
    if (!asset?.uri) throw new Error("Please select media first.");

    const video = asset.type === "video";
    const form = new FormData();
    form.append("file", {
      uri: asset.uri,
      name: asset.fileName || `apnaworld_${Date.now()}.${video ? "mp4" : "jpg"}`,
      type: asset.mimeType || (video ? "video/mp4" : "image/jpeg")
    });
    form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;
    const response = await fetch(url, { method: "POST", body: form });
    const result = await response.json();

    if (!response.ok || !result.secure_url) {
      throw new Error(result.error?.message || "Upload failed. Check Cloudinary preset.");
    }

    return {
      mediaUrl: result.secure_url,
      mediaType: result.resource_type === "video" ? "video" : "image"
    };
  }

  async function publishContent() {
    if (!selectedMedia) {
      return Alert.alert("Select media", "Choose a photo or video first.");
    }
    if (contentType === "clips" && selectedMedia.type !== "video") {
      return Alert.alert("Video required", "ApnaClips accepts videos only.");
    }
    try {
      setBusy(true);
      const media = await uploadMedia(selectedMedia);
      const item = {
        uid: user.uid,
        userName: profile?.name || "User",
        caption: clean(caption),
        ...media,
        likes: [],
        comments: [],
        savedBy: [],
        views: 0,
        createdAt: serverTimestamp()
      };
      await addDoc(collection(db, contentType), item);
      setCaption("");
      setSelectedMedia(null);
      Alert.alert("Published", "Your content is now on ApnaWorld.");
      setScreen(contentType === "clips" ? "ApnaClips" : "Home");
    } catch (e) {
      Alert.alert("Upload error", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function notify(uid, message) {
    if (!uid || uid === user.uid) return;
    await addDoc(collection(db, "notifications", uid, "items"), {
      message,
      from: user.uid,
      createdAt: serverTimestamp(),
      read: false
    });
  }

  async function toggleLike(item, type) {
    try {
      const liked = (item.likes || []).includes(user.uid);
      await updateDoc(doc(db, type, item.id), {
        likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
      if (!liked) {
        await notify(item.uid, `${profile?.name || "Someone"} liked your content.`);
      }
    } catch (e) {
      Alert.alert("Like error", e.message);
    }
  }

  async function addComment() {
    if (!clean(commentText) || !commentItem) return;
    try {
      const comment = {
        uid: user.uid,
        name: profile?.name || "User",
        text: clean(commentText),
        createdAt: Date.now()
      };
      await updateDoc(doc(db, commentItem.type, commentItem.id), {
        comments: arrayUnion(comment)
      });
      await notify(commentItem.uid, `${profile?.name || "Someone"} commented on your content.`);
      setCommentText("");
      setCommentItem(null);
    } catch (e) {
      Alert.alert("Comment error", e.message);
    }
  }

  async function toggleSave(item, type) {
    try {
      const saved = (item.savedBy || []).includes(user.uid);
      await updateDoc(doc(db, type, item.id), {
        savedBy: saved ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
      await updateDoc(doc(db, "users", user.uid), {
        savedPosts: saved ? arrayRemove(item.id) : arrayUnion(item.id)
      });
      Alert.alert(saved ? "Removed" : "Saved", saved ? "Post removed from saved." : "Post saved.");
    } catch (e) {
      Alert.alert("Save error", e.message);
    }
  }

  async function shareItem(item) {
    try {
      await Share.share({
        message: `See this on ApnaWorld: ${item.caption || ""}\n${item.mediaUrl || ""}`
      });
    } catch (e) {
      console.log(e);
    }
  }

  async function searchPeople() {
    if (!clean(searchText)) {
      setPeople([]);
      return;
    }
    try {
      const snap = await getDocs(query(collection(db, "publicProfiles"), limit(300)));
      const term = clean(searchText).toLowerCase();
      setPeople(snap.docs
        .map(d => ({ uid: d.id, ...d.data() }))
        .filter(p =>
          p.uid !== user.uid &&
          (`${p.name || ""} ${p.city || ""} ${p.bio || ""}`)
            .toLowerCase().includes(term)
        ));
    } catch (e) {
      Alert.alert("Search error", e.message);
    }
  }

  async function followUser(person) {
    if (!person?.uid || person.uid === user.uid) return;
    const edgeId = `${user.uid}_${person.uid}`;
    try {
      if (following.includes(person.uid)) {
        await deleteDoc(doc(db, "follows", edgeId));
        Alert.alert("Following", "You unfollowed this account.");
      } else {
        await setDoc(doc(db, "follows", edgeId), {
          followerUid: user.uid,
          followingUid: person.uid,
          createdAt: serverTimestamp()
        });
        await notify(person.uid, `${profile?.name || "Someone"} started following you.`);
        Alert.alert("Following", "You are now following this account.");
      }
    } catch (e) {
      Alert.alert("Follow error", e.message);
    }
  }

  async function openChat(person) {
    if (!person?.uid || person.uid === user.uid) return;
    const id = chatIdFor(user.uid, person.uid);
    try {
      const ref = doc(db, "chats", id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          members: [user.uid, person.uid],
          lastMessage: "",
          updatedAt: serverTimestamp()
        });
      }
      setChatUser(person);
      setScreen("Chat");
    } catch (e) {
      Alert.alert("Chat error", e.message);
    }
  }

  async function sendMessage() {
    if (!clean(chatText) || !chatUser) return;
    const id = chatIdFor(user.uid, chatUser.uid);
    try {
      const message = clean(chatText);
      await addDoc(collection(db, "chats", id, "messages"), {
        senderUid: user.uid,
        text: message,
        createdAt: serverTimestamp()
      });
      await updateDoc(doc(db, "chats", id), {
        lastMessage: message,
        updatedAt: serverTimestamp()
      });
      setChatText("");
    } catch (e) {
      Alert.alert("Message error", e.message);
    }
  }

  async function viewPerson(uid) {
    try {
      const snap = await getDoc(doc(db, "publicProfiles", uid));
      if (snap.exists()) {
        setViewProfile(snap.data());
        setScreen("UserProfile");
      }
    } catch (e) {
      Alert.alert("Profile error", e.message);
    }
  }

  function PostCard({ item, type = "posts" }) {
    const liked = (item.likes || []).includes(user.uid);
    const saved = (item.savedBy || []).includes(user.uid);
    return (
      <View style={s.card}>
        <TouchableOpacity onPress={() => viewPerson(item.uid)} style={s.postHeader}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{(item.userName || "U")[0].toUpperCase()}</Text>
          </View>
          <Text style={s.postName}>{item.userName || "ApnaWorld User"}</Text>
        </TouchableOpacity>
        {item.mediaType === "video"
          ? <ClipVideo url={item.mediaUrl} />
          : <Image source={{ uri: item.mediaUrl }} style={s.postImage} />}
        {!!item.caption && <Text style={s.caption}>{item.caption}</Text>}
        <View style={s.actions}>
          <TouchableOpacity onPress={() => toggleLike(item, type)}>
            <Text style={s.actionText}>{liked ? "❤️" : "🤍"} {item.likes?.length || 0}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setCommentItem({ ...item, type })}>
            <Text style={s.actionText}>💬 {item.comments?.length || 0}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => shareItem(item)}>
            <Text style={s.actionText}>↗ Share</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => toggleSave(item, type)}>
            <Text style={s.actionText}>{saved ? "🔖 Saved" : "🔖 Save"}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function PersonRow({ person }) {
    const isFollowing = following.includes(person.uid);
    return (
      <View style={s.personRow}>
        <TouchableOpacity style={s.personInfo} onPress={() => viewPerson(person.uid)}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{(person.name || "U")[0].toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.postName}>{person.name || "User"}</Text>
            <Text style={s.small}>{person.city || "India"}</Text>
          </View>
        </TouchableOpacity>
        <Btn title={isFollowing ? "Following" : "Follow"} light={isFollowing} onPress={() => followUser(person)} />
        <TouchableOpacity onPress={() => openChat(person)} style={s.messageBtn}>
          <Text style={{ color: "#1877F2", fontWeight: "700" }}>Chat</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return <View style={s.center}><ActivityIndicator size="large" color="#1877F2" /></View>;
  }

  if (!user) {
    return (
      <SafeAreaView style={s.authPage}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <Text style={s.logo}>ApnaWorld</Text>
        <Text style={s.tagline}>Connect with people across the world</Text>
        {authMode === "register" && <Field value={name} onChangeText={setName} placeholder="Full name" />}
        <Field value={email} onChangeText={setEmail} placeholder="Email address" />
        <Field value={password} onChangeText={setPassword} placeholder="Password (minimum 6 characters)" secure />
        {authMode === "register" && <Field value={city} onChangeText={setCity} placeholder="City" />}
        <Btn title={busy ? "Please wait..." : authMode === "login" ? "Log In" : "Create Account"} onPress={authMode === "login" ? login : register} disabled={busy} />
        <TouchableOpacity onPress={() => setAuthMode(authMode === "login" ? "register" : "login")}>
          <Text style={s.switchText}>
            {authMode === "login" ? "Create a new account" : "Already have an account? Log in"}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.page}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={s.topBar}>
        <Text style={s.logoSmall}>ApnaWorld</Text>
        <TouchableOpacity onPress={() => setScreen("Notifications")}>
          <Text style={s.topIcon}>🔔</Text>
        </TouchableOpacity>
      </View>

      {screen === "Home" && (
        <ScrollView>
          <View style={s.storyBar}>
            <TouchableOpacity onPress={() => pickMedia("stories")} style={s.story}>
              <View style={s.storyCircle}><Text style={s.storyPlus}>＋</Text></View>
              <Text style={s.small}>Your Story</Text>
            </TouchableOpacity>
            {stories.slice(0, 12).map(item => (
              <TouchableOpacity key={item.id} style={s.story} onPress={() => Alert.alert(item.userName || "Story", item.caption || "Story")}>
                <View style={s.storyCircle}>
                  <Text style={s.avatarText}>{(item.userName || "U")[0].toUpperCase()}</Text>
                </View>
                <Text style={s.small} numberOfLines={1}>{item.userName || "User"}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={s.createRow}>
            <Btn title="＋ Photo Post" onPress={() => pickMedia("posts")} />
            <Btn title="＋ ApnaClip" onPress={() => pickMedia("clips")} light />
          </View>
          {posts.map(item => <PostCard key={item.id} item={item} type="posts" />)}
          {posts.length === 0 && <Text style={s.empty}>No posts yet. Create your first post!</Text>}
        </ScrollView>
      )}

      {screen === "Search" && (
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={s.heading}>Discover People</Text>
          <Field value={searchText} onChangeText={setSearchText} placeholder="Search name, city or bio" />
          <Btn title="Search" onPress={searchPeople} />
          {people.map(person => <PersonRow key={person.uid} person={person} />)}
          {people.length === 0 && <Text style={s.empty}>Search for people across India.</Text>}
        </ScrollView>
      )}

      {screen === "ApnaClips" && (
        <ScrollView>
          <Text style={s.heading}>ApnaClips</Text>
          <Btn title="＋ Upload a Clip" onPress={() => pickMedia("clips")} />
          {clips.map(item => <PostCard key={item.id} item={item} type="clips" />)}
          {clips.length === 0 && <Text style={s.empty}>No clips yet. Upload your first video!</Text>}
        </ScrollView>
      )}

      {screen === "Create" && (
        <ScrollView>
          <Text style={s.heading}>Create {contentType === "clips" ? "ApnaClip" : contentType === "stories" ? "Story" : "Post"}</Text>
          {selectedMedia?.type === "video"
            ? <Text style={s.empty}>Video selected</Text>
            : selectedMedia?.uri
              ? <Image source={{ uri: selectedMedia.uri }} style={s.preview} />
              : null}
          <Field value={caption} onChangeText={setCaption} placeholder="Write a caption..." multiline />
          <Btn title={busy ? "Uploading..." : "Publish"} onPress={publishContent} disabled={busy} />
          <Btn title="Choose different media" light onPress={() => pickMedia(contentType)} />
        </ScrollView>
      )}

      {screen === "Profile" && (
        <ScrollView>
          <View style={s.profileTop}>
            <View style={s.bigAvatar}>
              <Text style={s.bigAvatarText}>{(profile?.name || "U")[0].toUpperCase()}</Text>
            </View>
            <Text style={s.profileName}>{profile?.name || "Your Name"}</Text>
            <Text style={s.small}>{profile?.city || "Add your city"}</Text>
            <Text style={s.bio}>{profile?.bio || "Add a bio to introduce yourself."}</Text>
            <Text style={s.small}>{posts.filter(p => p.uid === user.uid).length} Posts  •  {following.length} Following</Text>
          </View>
          <Text style={s.heading}>Edit Profile</Text>
          <Field value={name} onChangeText={setName} placeholder="Your name" />
          <Field value={city} onChangeText={setCity} placeholder="City" />
          <Field value={bio} onChangeText={setBio} placeholder="Bio" multiline />
          <Btn title={busy ? "Saving..." : "Save Profile"} onPress={saveProfile} disabled={busy} />
          <Btn title="Log Out" light onPress={logout} />
          <Text style={s.heading}>Your Posts</Text>
          {posts.filter(p => p.uid === user.uid).map(item => <PostCard key={item.id} item={item} type="posts" />)}
        </ScrollView>
      )}

      {screen === "UserProfile" && viewProfile && (
        <ScrollView>
          <Btn title="← Back" light onPress={() => setScreen("Search")} />
          <View style={s.profileTop}>
            <View style={s.bigAvatar}>
              <Text style={s.bigAvatarText}>{(viewProfile.name || "U")[0].toUpperCase()}</Text>
            </View>
            <Text style={s.profileName}>{viewProfile.name || "ApnaWorld User"}</Text>
            <Text style={s.small}>{viewProfile.city || "India"}</Text>
            <Text style={s.bio}>{viewProfile.bio || ""}</Text>
            <Btn title={following.includes(viewProfile.uid) ? "Following" : "Follow"} onPress={() => followUser(viewProfile)} />
            <Btn title="Message" light onPress={() => openChat(viewProfile)} />
          </View>
          {posts.filter(p => p.uid === viewProfile.uid).map(item => <PostCard key={item.id} item={item} type="posts" />)}
        </ScrollView>
      )}

      {screen === "Notifications" && (
        <ScrollView>
          <Text style={s.heading}>Notifications</Text>
          {notifications.map(item => (
            <View key={item.id} style={s.card}>
              <Text style={s.caption}>{item.message || "New notification"}</Text>
            </View>
          ))}
          {notifications.length === 0 && <Text style={s.empty}>No notifications yet.</Text>}
        </ScrollView>
      )}

      {screen === "Chats" && (
        <ScrollView>
          <Text style={s.heading}>Messages</Text>
          {chatList.map(item => (
            <TouchableOpacity key={item.id} style={s.personRow} onPress={() => openChat(item.other)}>
              <View style={s.personInfo}>
                <View style={s.avatar}><Text style={s.avatarText}>{(item.other?.name || "U")[0].toUpperCase()}</Text></View>
                <View>
                  <Text style={s.postName}>{item.other?.name || "User"}</Text>
                  <Text style={s.small}>{item.lastMessage || "Start a conversation"}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
          {chatList.length === 0 && <Text style={s.empty}>Your conversations will appear here.</Text>}
        </ScrollView>
      )}

      {screen === "Chat" && chatUser && (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={s.chatHeader}>
            <TouchableOpacity onPress={() => setScreen("Chats")}><Text style={s.actionText}>← Back</Text></TouchableOpacity>
            <Text style={s.postName}>{chatUser.name || "Chat"}</Text>
          </View>
          <FlatList
            data={messages}
            keyExtractor={item => item.id}
            contentContainerStyle={{ padding: 12 }}
            renderItem={({ item }) => (
              <View style={[s.messageBubble, item.senderUid === user.uid ? s.myMessage : s.theirMessage]}>
                <Text style={{ color: "#17202A" }}>{item.text}</Text>
              </View>
            )}
          />
          <View style={s.chatInputRow}>
            <TextInput
              value={chatText}
              onChangeText={setChatText}
              placeholder="Write a message..."
              style={[s.input, { flex: 1, marginBottom: 0 }]}
            />
            <TouchableOpacity onPress={sendMessage} style={s.sendBtn}>
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Send</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {commentItem && (
        <View style={s.commentPanel}>
          <Text style={s.heading}>Comments</Text>
          <ScrollView style={{ maxHeight: 180 }}>
            {(commentItem.comments || []).map((c, i) => (
              <Text key={i} style={s.caption}>{c.name}: {c.text}</Text>
            ))}
          </ScrollView>
          <Field value={commentText} onChangeText={setCommentText} placeholder="Write a comment..." />
          <Btn title="Send Comment" onPress={addComment} />
          <Btn title="Close" light onPress={() => setCommentItem(null)} />
        </View>
      )}

      <View style={s.bottomNav}>
        {[
          ["Home", "⌂"],
          ["Search", "⌕"],
          ["ApnaClips", "▶"],
          ["Chats", "✉"],
          ["Profile", "☻"]
        ].map(([label, symbol]) => (
          <TouchableOpacity key={label} style={s.navItem} onPress={() => setScreen(label)}>
            <Text style={[s.navSymbol, screen === label && { color: "#1877F2" }]}>{symbol}</Text>
            <Text style={[s.navLabel, screen === label && { color: "#1877F2" }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F7F9FC" },
  authPage: { flex: 1, backgroundColor: "#FFFFFF", justifyContent: "center", padding: 22 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  logo: { fontSize: 36, fontWeight: "900", color: "#1877F2", textAlign: "center", marginBottom: 8 },
  logoSmall: { fontSize: 25, fontWeight: "900", color: "#1877F2" },
  tagline: { textAlign: "center", color: "#667085", marginBottom: 30 },
  topBar: {
    height: 55, backgroundColor: "#FFFFFF", flexDirection: "row",
    justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 16, borderBottomWidth: 1, borderColor: "#E4E7EC"
  },
  topIcon: { fontSize: 23 },
  btn: {
    backgroundColor: "#1877F2", padding: 13, borderRadius: 10,
    alignItems: "center", marginVertical: 6
  },
  lightBtn: { backgroundColor: "#EAF2FF", borderWidth: 1, borderColor: "#C7DBFF" },
  btnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  input: {
    backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#D0D5DD",
    borderRadius: 10, padding: 13, fontSize: 15, color: "#17202A",
    marginVertical: 7
  },
  switchText: { color: "#1877F2", textAlign: "center", marginTop: 18, fontWeight: "700" },
  heading: { fontSize: 22, fontWeight: "800", color: "#17202A", margin: 14 },
  storyBar: { flexDirection: "row", padding: 12, backgroundColor: "#FFFFFF" },
  story: { width: 72, alignItems: "center", marginRight: 8 },
  storyCircle: {
    width: 55, height: 55, borderRadius: 28, borderWidth: 3,
    borderColor: "#1877F2", justifyContent: "center",
    alignItems: "center", backgroundColor: "#EAF2FF"
  },
  storyPlus: { fontSize: 28, color: "#1877F2" },
  small: { fontSize: 12, color: "#667085", marginTop: 4 },
  createRow: { flexDirection: "row", paddingHorizontal: 10, gap: 8 },
  card: {
    backgroundColor: "#FFFFFF", marginVertical: 7, marginHorizontal: 10,
    borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: "#E4E7EC"
  },
  postHeader: { flexDirection: "row", alignItems: "center", padding: 12 },
  avatar: {
    width: 38, height: 38, borderRadius: 20, backgroundColor: "#DCEAFF",
    justifyContent: "center", alignItems: "center", marginRight: 9
  },
  avatarText: { color: "#1877F2", fontSize: 17, fontWeight: "800" },
  postName: { color: "#17202A", fontWeight: "800", fontSize: 15 },
  postImage: { width: "100%", height: 340, backgroundColor: "#EAECF0" },
  caption: { color: "#17202A", fontSize: 14, padding: 12 },
  actions: {
    flexDirection: "row", justifyContent: "space-around",
    padding: 12, borderTopWidth: 1, borderColor: "#EAECF0"
  },
  actionText: { color: "#344054", fontWeight: "600", fontSize: 13 },
  empty: { color: "#667085", textAlign: "center", padding: 25 },
  personRow: {
    backgroundColor: "#FFFFFF", marginHorizontal: 10, marginVertical: 5,
    padding: 10, borderRadius: 10, flexDirection: "row", alignItems: "center"
  },
  personInfo: { flex: 1, flexDirection: "row", alignItems: "center" },
  messageBtn: { padding: 10 },
  profileTop: { alignItems: "center", backgroundColor: "#FFFFFF", padding: 22, marginBottom: 10 },
  bigAvatar: {
    width: 95, height: 95, borderRadius: 50, backgroundColor: "#DCEAFF",
    justifyContent: "center", alignItems: "center", marginBottom: 10
  },
  bigAvatarText: { fontSize: 40, color: "#1877F2", fontWeight: "900" },
  profileName: { fontSize: 23, color: "#17202A", fontWeight: "900" },
  bio: { color: "#475467", margin: 8, textAlign: "center" },
  preview: { width: "100%", height: 300, resizeMode: "contain", marginVertical: 10 },
  chatHeader: {
    flexDirection: "row", alignItems: "center", gap: 20,
    padding: 14, backgroundColor: "#FFFFFF"
  },
  messageBubble: { padding: 11, borderRadius: 13, marginVertical: 4, maxWidth: "80%" },
  myMessage: { alignSelf: "flex-end", backgroundColor: "#DCEAFF" },
  theirMessage: { alignSelf: "flex-start", backgroundColor: "#FFFFFF" },
  chatInputRow: {
    flexDirection: "row", padding: 8, backgroundColor: "#FFFFFF",
    alignItems: "center", gap: 8
  },
  sendBtn: { backgroundColor: "#1877F2", padding: 14, borderRadius: 10 },
  commentPanel: {
    position: "absolute", bottom: 65, left: 8, right: 8,
    backgroundColor: "#FFFFFF", padding: 12, borderRadius: 14,
    borderWidth: 1, borderColor: "#D0D5DD", elevation: 8
  },
  bottomNav: {
    height: 58, backgroundColor: "#FFFFFF", flexDirection: "row",
    justifyContent: "space-around", alignItems: "center",
    borderTopWidth: 1, borderColor: "#E4E7EC"
  },
  navItem: { flex: 1, alignItems: "center" },
  navSymbol: { fontSize: 20, color: "#667085" },
  navLabel: { fontSize: 10, color: "#667085", fontWeight: "600" }
});
