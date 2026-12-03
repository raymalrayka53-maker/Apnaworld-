
import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, SafeAreaView,
  Image, StatusBar, Switch
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { initializeApp, getApps } from "firebase/app";
import {
  initializeAuth, getAuth, getReactNativePersistence,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged
} from "firebase/auth";

import {
  getFirestore, doc, setDoc, getDoc, addDoc, getDocs,
  collection, query, where, orderBy, limit, onSnapshot,
  serverTimestamp, updateDoc, deleteDoc, arrayUnion,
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

function Btn({ title, onPress, secondary, disabled }) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, secondary && styles.secondary, disabled && { opacity: 0.5 }]}
    >
      <Text style={[styles.buttonText, secondary && { color: "#1877F2" }]}>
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
      style={[styles.input, multiline && { minHeight: 85 }]}
    />
  );
}

function Heading({ children }) {
  return <Text style={styles.heading}>{children}</Text>;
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
  const [mediaUrl, setMediaUrl] = useState("");
  const [storyText, setStoryText] = useState("");
  const [storyUrl, setStoryUrl] = useState("");
  const [clipCaption, setClipCaption] = useState("");
  const [clipUrl, setClipUrl] = useState("");
  const [commentText, setCommentText] = useState("");
  const [selectedPost, setSelectedPost] = useState(null);

  const [chatText, setChatText] = useState("");
  const [chatPerson, setChatPerson] = useState(null);
  const [messages, setMessages] = useState([]);

  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [clips, setClips] = useState([]);
  const [people, setPeople] = useState([]);
  const [following, setFollowing] = useState([]);
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [myChats, setMyChats] = useState([]);

  const [privateAccount, setPrivateAccount] = useState(false);
  const [cityVisible, setCityVisible] = useState(true);
  const [nearbyVisible, setNearbyVisible] = useState(true);

  async function loadProfile(uid) {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);

    const data = snap.exists() ? snap.data() : {
      uid,
      name: "",
      email: auth.currentUser?.email || "",
      city: "",
      bio: "",
      photoUrl: "",
      privateAccount: false,
      cityVisible: true,
      nearbyVisible: true
    };

    if (!snap.exists()) await setDoc(ref, data);

    setProfile(data);
    setName(data.name || "");
    setCity(data.city || "");
    setBio(data.bio || "");
    setPrivateAccount(!!data.privateAccount);
    setCityVisible(data.cityVisible !== false);
    setNearbyVisible(data.nearbyVisible !== false);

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

    const unsubs = [];

    unsubs.push(onSnapshot(
      query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(50)),
      snap => setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log("Posts:", e.message)
    ));

    unsubs.push(onSnapshot(
      query(collection(db, "stories"), orderBy("createdAt", "desc"), limit(100)),
      snap => setStories(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log("Stories:", e.message)
    ));

    unsubs.push(onSnapshot(
      query(collection(db, "clips"), orderBy("createdAt", "desc"), limit(50)),
      snap => setClips(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.log("Clips:", e.message)
    ));

    unsubs.push(onSnapshot(
      query(collection(db, "follows"), where("followerUid", "==", user.uid)),
      snap => setFollowing(snap.docs.map(d => d.data().followingUid))
    ));

    unsubs.push(onSnapshot(
      query(collection(db, "followRequests"), where("toUid", "==", user.uid)),
      snap => setRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    ));

    unsubs.push(onSnapshot(
      query(collection(db, "notifications"), where("toUid", "==", user.uid), limit(50)),
      snap => setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    ));

    unsubs.push(onSnapshot(
      query(collection(db, "chats"), where("members", "array-contains", user.uid)),
      snap => setMyChats(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    ));

    return () => unsubs.forEach(fn => fn());
  }, [user]);

  useEffect(() => {
    if (!user || !chatPerson) return;

    const id = chatId(user.uid, chatPerson.uid);
    const q = query(
      collection(db, "chats", id, "messages"),
      orderBy("createdAt", "asc"),
      limit(100)
    );

    return onSnapshot(q, snap => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, e => console.log("Chat:", e.message));
  }, [user, chatPerson]);

  async function register() {
    if (!clean(name) || !clean(email) || password.length < 6) {
      return Alert.alert("Required", "Enter your name, email and password (minimum 6 characters).");
    }

    try {
      setBusy(true);
      const result = await createUserWithEmailAndPassword(auth, clean(email), password);

      await setDoc(doc(db, "users", result.user.uid), {
        uid: result.user.uid,
        name: clean(name),
        email: clean(email),
        city: clean(city),
        bio: "",
        photoUrl: "",
        privateAccount: false,
        cityVisible: true,
        nearbyVisible: true,
        createdAt: serverTimestamp()
      });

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
        name: clean(name),
        city: clean(city),
        bio: clean(bio),
        privateAccount,
        cityVisible,
        nearbyVisible,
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
      const snap = await getDocs(query(collection(db, "publicProfiles"), limit(200)));

      const blockedSnap = await getDocs(query(
        collection(db, "blocks"),
        where("byUid", "==", user.uid)
      ));
      const blocked = blockedSnap.docs.map(d => d.data().blockedUid);

      const rows = snap.docs
        .map(d => d.data())
        .filter(p => p.uid !== user.uid && !blocked.includes(p.uid))
        .filter(p => !search || (
          (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
          (p.city || "").toLowerCase().includes(search.toLowerCase())
        ));

      setPeople(rows);
    } catch (e) {
      Alert.alert("Discovery error", e.message);
    }
  }

  async function notify(toUid, type, message) {
    if (!toUid || toUid === user.uid) return;

    await addDoc(collection(db, "notifications"), {
      toUid,
      fromUid: user.uid,
      fromName: profile?.name || name,
      type,
      message,
      read: false,
      createdAt: serverTimestamp()
    });
  }

  async function followPerson(person) {
    if (!person?.uid || person.uid === user.uid) return;

    const id = `${user.uid}_${person.uid}`;

    try {
      if (following.includes(person.uid)) {
        await deleteDoc(doc(db, "follows", id));
        return;
      }

      if (person.privateAccount) {
        await setDoc(doc(db, "followRequests", id), {
          fromUid: user.uid,
          toUid: person.uid,
          createdAt: serverTimestamp()
        });
        await notify(person.uid, "follow_request", "sent you a follow request");
        Alert.alert("Request sent", "Follow request sent.");
      } else {
        await setDoc(doc(db, "follows", id), {
          followerUid: user.uid,
          followingUid: person.uid,
          createdAt: serverTimestamp()
        });
        await notify(person.uid, "follow", "started following you");
      }
    } catch (e) {
      Alert.alert("Follow error", e.message);
    }
  }

  async function acceptRequest(req) {
    try {
      await setDoc(doc(db, "follows", `${req.fromUid}_${user.uid}`), {
        followerUid: req.fromUid,
        followingUid: user.uid,
        createdAt: serverTimestamp()
      });
      await deleteDoc(doc(db, "followRequests", req.id));
      await notify(req.fromUid, "follow_accepted", "accepted your follow request");
      Alert.alert("Success", "Follow request accepted.");
    } catch (e) {
      Alert.alert("Request error", e.message);
    }
  }

  async function rejectRequest(req) {
    try {
      await deleteDoc(doc(db, "followRequests", req.id));
      Alert.alert("Done", "Request rejected.");
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  }

  async function createPost() {
    if (!clean(caption)) return Alert.alert("Write something first.");

    try {
      await addDoc(collection(db, "posts"), {
        uid: user.uid,
        name: profile?.name || name,
        caption: clean(caption),
        photoUrl: clean(mediaUrl),
        createdAt: serverTimestamp(),
        likes: [],
        commentsCount: 0
      });

      setCaption("");
      setMediaUrl("");
      setScreen("Home");
    } catch (e) {
      Alert.alert("Post error", e.message);
    }
  }

  async function likePost(post) {
    try {
      const liked = (post.likes || []).includes(user.uid);

      await updateDoc(doc(db, "posts", post.id), {
        likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });

      if (!liked) await notify(post.uid, "like", "liked your post");
    } catch (e) {
      Alert.alert("Like error", e.message);
    }
  }

  async function openComments(post) {
    setSelectedPost(post);
    setScreen("Comments");
  }

  async function sendComment() {
    if (!selectedPost || !clean(commentText)) return;

    try {
      await addDoc(collection(db, "posts", selectedPost.id, "comments"), {
        uid: user.uid,
        name: profile?.name || name,
        text: clean(commentText),
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, "posts", selectedPost.id), {
        commentsCount: (selectedPost.commentsCount || 0) + 1
      });

      await notify(selectedPost.uid, "comment", "commented on your post");
      setCommentText("");
    } catch (e) {
      Alert.alert("Comment error", e.message);
    }
  }

  async function createStory() {
    if (!clean(storyText) && !clean(storyUrl)) {
      return Alert.alert("Add story text or a media URL.");
    }

    try {
      await addDoc(collection(db, "stories"), {
        uid: user.uid,
        name: profile?.name || name,
        text: clean(storyText),
        mediaUrl: clean(storyUrl),
        createdAt: serverTimestamp(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000
      });

      setStoryText("");
      setStoryUrl("");
      setScreen("Home");
      Alert.alert("Success", "Story published.");
    } catch (e) {
      Alert.alert("Story error", e.message);
    }
  }

  async function createClip() {
    if (!clean(clipUrl)) {
      return Alert.alert("Enter a video URL first.");
    }

    try {
      await addDoc(collection(db, "clips"), {
        uid: user.uid,
        name: profile?.name || name,
        caption: clean(clipCaption),
        videoUrl: clean(clipUrl),
        likes: [],
        createdAt: serverTimestamp()
      });

      setClipCaption("");
      setClipUrl("");
      setScreen("ApnaClips");
      Alert.alert("Success", "ApnaClip published.");
    } catch (e) {
      Alert.alert("Clip error", e.message);
    }
  }

  async function likeClip(clip) {
    try {
      const liked = (clip.likes || []).includes(user.uid);
      await updateDoc(doc(db, "clips", clip.id), {
        likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
      });
    } catch (e) {
      Alert.alert("Like error", e.message);
    }
  }

  async function openChat(person) {
    if (!person?.uid || person.uid === user.uid) return;

    setChatPerson(person);
    setScreen("Chat");

    try {
      const id = chatId(user.uid, person.uid);
      await setDoc(doc(db, "chats", id), {
        members: [user.uid, person.uid],
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {
      Alert.alert("Chat error", e.message);
    }
  }

  async function sendMessage() {
    if (!clean(chatText) || !chatPerson) return;

    try {
      const id = chatId(user.uid, chatPerson.uid);

      await addDoc(collection(db, "chats", id, "messages"), {
        senderUid: user.uid,
        text: clean(chatText),
        createdAt: serverTimestamp()
      });

      await updateDoc(doc(db, "chats", id), {
        updatedAt: serverTimestamp(),
        lastMessage: clean(chatText)
      });

      setChatText("");
    } catch (e) {
      Alert.alert("Message error", e.message);
    }
  }

  async function blockPerson(person) {
    Alert.alert("Block user", `Block ${person.name || "this user"}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Block",
        style: "destructive",
        onPress: async () => {
          try {
            await setDoc(doc(db, "blocks", `${user.uid}_${person.uid}`), {
              byUid: user.uid,
              blockedUid: person.uid,
              createdAt: serverTimestamp()
            });
            setPeople(prev => prev.filter(p => p.uid !== person.uid));
            Alert.alert("Blocked", "This user is blocked.");
          } catch (e) {
            Alert.alert("Block error", e.message);
          }
        }
      }
    ]);
  }

  async function reportPerson(person) {
    Alert.prompt
      ? Alert.prompt("Report user", "Enter a reason", async reason => {
          if (!clean(reason)) return;
          try {
            await addDoc(collection(db, "reports"), {
              byUid: user.uid,
              reportedUid: person.uid,
              reason: clean(reason),
              createdAt: serverTimestamp()
            });
            Alert.alert("Report sent", "Thank you for helping keep ApnaWorld safe.");
          } catch (e) {
            Alert.alert("Report error", e.message);
          }
        })
      : Alert.alert("Report", "Please contact ApnaWorld support to report this account.");
  }

  async function markNotificationRead(n) {
    try {
      await updateDoc(doc(db, "notifications", n.id), { read: true });
    } catch (e) {
      console.log(e.message);
    }
  }

  async function logout() {
    await signOut(auth);
    setScreen("Home");
    setChatPerson(null);
  }

  function showPersonActions(person) {
    Alert.alert(person.name || "User", "Choose an action", [
      { text: "Cancel", style: "cancel" },
      { text: "Chat", onPress: () => openChat(person) },
      { text: "Block", style: "destructive", onPress: () => blockPerson(person) },
      { text: "Report", onPress: () => reportPerson(person) }
    ]);
  }

  function renderPost(post) {
    return (
      <View key={post.id} style={styles.card}>
        <Text style={styles.postName}>{post.name || "ApnaWorld User"}</Text>
        {!!post.photoUrl && (
          <Image source={{ uri: post.photoUrl }} style={styles.postImage} />
        )}
        <Text style={styles.postText}>{post.caption}</Text>
        <View style={styles.row}>
          <Btn secondary title={`${(post.likes || []).length} Likes`} onPress={() => likePost(post)} />
          <Btn secondary title={`Comments (${post.commentsCount || 0})`} onPress={() => openComments(post)} />
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1877F2" />
        <Text style={styles.muted}>Loading ApnaWorld...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.auth}>
          <Text style={styles.logo}>ApnaWorld</Text>
          <Text style={styles.subtitle}>Connect with people across India</Text>

          {mode === "register" && <>
            <Field value={name} onChangeText={setName} placeholder="Full name" />
            <Field value={city} onChangeText={setCity} placeholder="City" />
          </>}

          <Field value={email} onChangeText={setEmail} placeholder="Email address" />
          <Field value={password} onChangeText={setPassword} placeholder="Password (minimum 6 characters)" secure />

          <Btn
            title={busy ? "Please wait..." : mode === "login" ? "Log In" : "Create Account"}
            disabled={busy}
            onPress={mode === "login" ? login : register}
          />

          <Btn
            secondary
            title={mode === "login" ? "Create new account" : "Already have an account? Log in"}
            onPress={() => setMode(mode === "login" ? "register" : "login")}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <Text style={styles.headerLogo}>ApnaWorld</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.link}>Log out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.nav}>
        {[
          "Home", "Discover", "Create", "Stories", "ApnaClips",
          "Chat", "Requests", "Notifications", "Profile"
        ].map(x => (
          <TouchableOpacity key={x} onPress={() => setScreen(x)} style={styles.navItem}>
            <Text style={[styles.navText, screen === x && styles.activeNav]}>{x}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {screen === "Home" && (
        <ScrollView>
          <Heading>Your Feed</Heading>

          <Text style={styles.subheading}>Stories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity style={styles.storyBubble} onPress={() => setScreen("Stories")}>
              <Text style={styles.storyPlus}>＋</Text>
              <Text style={styles.smallText}>Add Story</Text>
            </TouchableOpacity>

            {stories.filter(s => s.expiresAt > Date.now()).map(s => (
              <TouchableOpacity
                key={s.id}
                style={styles.storyBubble}
                onPress={() => Alert.alert(s.name || "Story", s.text || s.mediaUrl || "")}
              >
                <Text style={styles.storyPlus}>◉</Text>
                <Text numberOfLines={1} style={styles.smallText}>{s.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.quickButtons}>
            <Btn title="Create Post" onPress={() => setScreen("Create")} />
            <Btn secondary title="Create Story" onPress={() => setScreen("Stories")} />
            <Btn secondary title="Watch ApnaClips" onPress={() => setScreen("ApnaClips")} />
          </View>

          {posts.map(renderPost)}
          {!posts.length && <Text style={styles.empty}>No posts yet. Create the first post!</Text>}
        </ScrollView>
      )}

      {screen === "Discover" && (
        <ScrollView>
          <Heading>Discover People</Heading>
          <Field value={search} onChangeText={setSearch} placeholder="Search name or city" />
          <Btn title="Search across India" onPress={discoverPeople} />

          {people.map(p => (
            <View key={p.uid} style={styles.person}>
              <View style={{ flex: 1 }}>
                <Text style={styles.postName}>{p.name || "ApnaWorld User"}</Text>
                <Text style={styles.muted}>{p.city || "India"}</Text>
                <Text style={styles.smallText}>{p.bio || ""}</Text>
              </View>
              <View style={{ width: 110 }}>
                <Btn title={following.includes(p.uid) ? "Following" : "Follow"} onPress={() => followPerson(p)} />
                <Btn secondary title="Chat" onPress={() => openChat(p)} />
                <Btn secondary title="More" onPress={() => showPersonActions(p)} />
              </View>
            </View>
          ))}
          {!people.length && <Text style={styles.empty}>Search to discover people.</Text>}
        </ScrollView>
      )}

      {screen === "Create" && (
        <ScrollView style={styles.form}>
          <Heading>Create a Post</Heading>
          <Field value={caption} onChangeText={setCaption} placeholder="What's on your mind?" multiline />
          <Field value={mediaUrl} onChangeText={setMediaUrl} placeholder="Photo URL (optional)" />
          <Text style={styles.hint}>Use a publicly accessible image URL. Direct phone gallery upload needs a storage service.</Text>
          <Btn title="Publish Post" onPress={createPost} />
        </ScrollView>
      )}

      {screen === "Stories" && (
        <ScrollView style={styles.form}>
          <Heading>Create a Story</Heading>
          <Field value={storyText} onChangeText={setStoryText} placeholder="Write your story..." multiline />
          <Field value={storyUrl} onChangeText={setStoryUrl} placeholder="Photo or video URL (optional)" />
          <Btn title="Publish Story (24 hours)" onPress={createStory} />
          <Heading>Recent Stories</Heading>
          {stories.filter(s => s.expiresAt > Date.now()).map(s => (
            <View key={s.id} style={styles.card}>
              <Text style={styles.postName}>{s.name}</Text>
              {!!s.mediaUrl && <Image source={{ uri: s.mediaUrl }} style={styles.postImage} />}
              <Text>{s.text}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {screen === "ApnaClips" && (
        <ScrollView>
          <Heading>ApnaClips</Heading>
          <View style={styles.form}>
            <Field value={clipCaption} onChangeText={setClipCaption} placeholder="Clip caption" />
            <Field value={clipUrl} onChangeText={setClipUrl} placeholder="Public video URL" />
            <Btn title="Publish ApnaClip" onPress={createClip} />
          </View>

          {clips.map(c => (
            <View key={c.id} style={styles.card}>
              <Text style={styles.postName}>{c.name || "ApnaWorld User"}</Text>
              <Text style={styles.postText}>{c.caption}</Text>
              <Text style={styles.hint}>Video link:</Text>
              <Text style={styles.link}>{c.videoUrl}</Text>
              <Btn secondary title="Like Clip" onPress={() => likeClip(c)} />
              <Btn title="Open Video" onPress={() => Alert.alert("Video URL", c.videoUrl)} />
            </View>
          ))}
          {!clips.length && <Text style={styles.empty}>No clips yet. Publish the first ApnaClip!</Text>}
        </ScrollView>
      )}

      {screen === "Chat" && (
        <View style={{ flex: 1 }}>
          <Heading>{chatPerson ? `Chat with ${chatPerson.name}` : "Your Chats"}</Heading>

          {!chatPerson ? (
            <ScrollView>
              {myChats.map(c => {
                const otherUid = (c.members || []).find(x => x !== user.uid);
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={styles.person}
                    onPress={async () => {
                      try {
                        const snap = await getDoc(doc(db, "publicProfiles", otherUid));
                        if (snap.exists()) {
                          setChatPerson(snap.data());
                        } else {
                          Alert.alert("User unavailable");
                        }
                      } catch (e) {
                        Alert.alert("Chat error", e.message);
                      }
                    }}
                  >
                    <Text style={styles.postName}>Conversation</Text>
                    <Text style={styles.muted}>{c.lastMessage || "Open chat"}</Text>
                  </TouchableOpacity>
                );
              })}
              <Text style={styles.empty}>To start a chat, discover a person and tap Chat.</Text>
            </ScrollView>
          ) : (
            <>
              <Btn secondary title="Back to chats" onPress={() => setChatPerson(null)} />
              <ScrollView style={{ flex: 1 }}>
                {messages.map(m => (
                  <View key={m.id} style={[
                    styles.message,
                    m.senderUid === user.uid && styles.myMessage
                  ]}>
                    <Text>{m.text}</Text>
                  </View>
                ))}
              </ScrollView>
              <View style={styles.chatInputRow}>
                <View style={{ flex: 1 }}>
                  <Field value={chatText} onChangeText={setChatText} placeholder="Write a message" />
                </View>
                <Btn title="Send" onPress={sendMessage} />
              </View>
            </>
          )}
        </View>
      )}

      {screen === "Comments" && (
        <View style={{ flex: 1 }}>
          <Heading>Comments</Heading>
          {selectedPost && (
            <View style={styles.card}>
              <Text style={styles.postName}>{selectedPost.name}</Text>
              <Text>{selectedPost.caption}</Text>
            </View>
          )}
          <ScrollView style={{ flex: 1 }}>
            {selectedPost && (
              <CommentsList postId={selectedPost.id} />
            )}
          </ScrollView>
          <View style={styles.form}>
            <Field value={commentText} onChangeText={setCommentText} placeholder="Write a comment..." />
            <Btn title="Send Comment" onPress={sendComment} />
          </View>
        </View>
      )}

      {screen === "Requests" && (
        <ScrollView>
          <Heading>Follow Requests</Heading>
          {requests.map(r => (
            <View key={r.id} style={styles.person}>
              <Text style={{ flex: 1 }}>{r.fromUid}</Text>
              <View style={{ width: 110 }}>
                <Btn title="Accept" onPress={() => acceptRequest(r)} />
                <Btn secondary title="Reject" onPress={() => rejectRequest(r)} />
              </View>
            </View>
          ))}
          {!requests.length && <Text style={styles.empty}>No pending follow requests.</Text>}
        </ScrollView>
      )}

      {screen === "Notifications" && (
        <ScrollView>
          <Heading>Notifications</Heading>
          {notifications.map(n => (
            <TouchableOpacity
              key={n.id}
              style={[styles.card, !n.read && { backgroundColor: "#EFF6FF" }]}
              onPress={() => markNotificationRead(n)}
            >
              <Text style={styles.postName}>{n.fromName || "ApnaWorld User"}</Text>
              <Text>{n.message}</Text>
              <Text style={styles.smallText}>{n.read ? "Read" : "Unread · Tap to mark as read"}</Text>
            </TouchableOpacity>
          ))}
          {!notifications.length && <Text style={styles.empty}>No notifications yet.</Text>}
        </ScrollView>
      )}

      {screen === "Profile" && (
        <ScrollView style={styles.form}>
          <Heading>My Profile</Heading>
          <Field value={name} onChangeText={setName} placeholder="Name" />
          <Field value={city} onChangeText={setCity} placeholder="City" />
          <Field value={bio} onChangeText={setBio} placeholder="Bio" multiline />

          <Text style={styles.settingTitle}>Privacy Settings</Text>

          <View style={styles.setting}>
            <Text>Private Account</Text>
            <Switch value={privateAccount} onValueChange={setPrivateAccount} />
          </View>

          <View style={styles.setting}>
            <Text>Show My City</Text>
            <Switch value={cityVisible} onValueChange={setCityVisible} />
          </View>

          <View style={styles.setting}>
            <Text>Nearby Visibility</Text>
            <Switch value={nearbyVisible} onValueChange={setNearbyVisible} />
          </View>

          <Btn title="Save Profile" onPress={saveProfile} />
          <Text style={styles.muted}>Account: {profile?.email || user.email}</Text>
          <Text style={styles.muted}>User ID: {user.uid}</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function CommentsList({ postId }) {
  const [comments, setComments] = useState([]);

  useEffect(() => {
    const q = query(
      collection(db, "posts", postId, "comments"),
      orderBy("createdAt", "asc"),
      limit(100)
    );

    return onSnapshot(q, snap => {
      setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, e => console.log("Comments:", e.message));
  }, [postId]);

  return comments.map(c => (
    <View key={c.id} style={styles.card}>
      <Text style={styles.postName}>{c.name || "User"}</Text>
      <Text>{c.text}</Text>
    </View>
  ));
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  auth: { flex: 1, justifyContent: "center", padding: 24 },
  logo: { fontSize: 36, fontWeight: "900", color: "#1877F2", textAlign: "center" },
  subtitle: { textAlign: "center", color: "#667085", marginBottom: 30 },
  header: {
    height: 58, paddingHorizontal: 18, flexDirection: "row",
    alignItems: "center", justifyContent: "space-between"
  },
  headerLogo: { fontSize: 24, fontWeight: "900", color: "#1877F2" },
  link: { color: "#1877F2", fontWeight: "700" },
  nav: { maxHeight: 52, borderBottomWidth: 1, borderColor: "#E9EDF3" },
  navItem: { paddingHorizontal: 13, justifyContent: "center" },
  navText: { color: "#667085", fontWeight: "700" },
  activeNav: { color: "#1877F2" },
  heading: { fontSize: 22, fontWeight: "800", color: "#172B4D", margin: 18 },
  subheading: { fontSize: 17, fontWeight: "800", marginHorizontal: 16, marginVertical: 8, color: "#172B4D" },
  input: {
    borderWidth: 1, borderColor: "#E0E5EC", borderRadius: 12,
    padding: 13, marginVertical: 6, color: "#172B4D",
    backgroundColor: "#FFFFFF"
  },
  button: {
    backgroundColor: "#1877F2", padding: 12, borderRadius: 11,
    alignItems: "center", marginVertical: 4
  },
  secondary: { backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#D7E8FF" },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  card: {
    marginHorizontal: 13, marginVertical: 7, padding: 14,
    borderWidth: 1, borderColor: "#E8ECF2", borderRadius: 14
  },
  postName: { fontWeight: "800", color: "#172B4D", fontSize: 16 },
  postText: { color: "#344054", marginVertical: 10, fontSize: 15 },
  postImage: { width: "100%", height: 230, borderRadius: 12, marginTop: 10 },
  person: {
    marginHorizontal: 13, padding: 12, borderBottomWidth: 1,
    borderColor: "#EAECF0", flexDirection: "row", alignItems: "center", gap: 8
  },
  muted: { color: "#667085", marginTop: 5 },
  smallText: { color: "#667085", fontSize: 12, marginTop: 4 },
  empty: { color: "#667085", textAlign: "center", padding: 25 },
  form: { padding: 16 },
  message: {
    alignSelf: "flex-start", backgroundColor: "#EFF6FF",
    padding: 12, borderRadius: 12, margin: 6, maxWidth: "85%"
  },
  myMessage: { alignSelf: "flex-end", backgroundColor: "#DCEBFF" },
  chatInputRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, gap: 6 },
  storyBubble: {
    width: 78, height: 90, marginHorizontal: 7, marginVertical: 8,
    borderRadius: 15, borderWidth: 1, borderColor: "#D7E8FF",
    backgroundColor: "#EFF6FF", alignItems: "center", justifyContent: "center"
  },
  storyPlus: { fontSize: 27, color: "#1877F2", fontWeight: "800" },
  quickButtons: { paddingHorizontal: 12, paddingVertical: 5 },
  settingTitle: { fontSize: 17, fontWeight: "800", marginTop: 18, color: "#172B4D" },
  setting: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", paddingVertical: 12,
    borderBottomWidth: 1, borderColor: "#EAECF0"
  },
  hint: { color: "#667085", fontSize: 12, marginVertical: 5 },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" }
});
