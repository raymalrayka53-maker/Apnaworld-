
import React, { useEffect, useState, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, SafeAreaView,
  Image, Share, FlatList, Dimensions, Modal,
  StatusBar, KeyboardAvoidingView, Platform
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
  addDoc, updateDoc, onSnapshot, query, orderBy,
  serverTimestamp, arrayUnion, arrayRemove, increment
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

const app = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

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

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } =
  Dimensions.get("window");

const COLORS = {
  primary: "#6750A4",
  dark: "#17131D",
  white: "#FFFFFF",
  background: "#F7F5FA",
  grey: "#88818F",
  border: "#E6E0EC",
  red: "#F44336"
};

function Btn({ title, onPress, secondary = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.button, secondary && styles.secondaryButton]}
    >
      <Text style={[
        styles.buttonText,
        secondary && { color: COLORS.primary }
      ]}>{title}</Text>
    </TouchableOpacity>
  );
}

function Input({ value, onChangeText, placeholder, secureTextEntry }) {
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

// TikTok style video player
function ClipPlayer({ item, active, onLike, onComment, onShare, onSave, liked, saved, onFollow, isFollowing }) {
  const player = useVideoPlayer(item.mediaUrl, p => {
    p.loop = true;
    p.muted = false;
  });

  useEffect(() => {
    if (active) {
      player.play();
    } else {
      player.pause();
    }
  }, [active, player]);

  return (
    <View style={styles.clipPage}>
      <VideoView
        player={player}
        style={styles.fullVideo}
        contentFit="cover"
        nativeControls={false}
      />

      <View style={styles.clipTop}>
        <Text style={styles.clipBrand}>ApnaClips</Text>
        <Text style={styles.clipFeed}>For You</Text>
      </View>

      <View style={styles.clipRight}>
        <TouchableOpacity onPress={() => onLike(item)}>
          <Text style={styles.clipIcon}>{liked ? "❤️" : "🤍"}</Text>
          <Text style={styles.clipCount}>{(item.likes || []).length}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onComment(item)}>
          <Text style={styles.clipIcon}>💬</Text>
          <Text style={styles.clipCount}>{(item.comments || []).length}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onShare(item)}>
          <Text style={styles.clipIcon}>↗️</Text>
          <Text style={styles.clipCount}>Share</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onSave(item)}>
          <Text style={styles.clipIcon}>{saved ? "🔖" : "📑"}</Text>
          <Text style={styles.clipCount}>Save</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onFollow(item)}>
          <Text style={styles.clipIcon}>➕</Text>
          <Text style={styles.clipCount}>
            {isFollowing ? "Joined" : "Join"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.clipBottom}>
        <Text style={styles.clipUser}>
          @{item.userName || "ApnaWorld User"}
        </Text>
        {item.caption ? (
          <Text style={styles.clipCaption}>{item.caption}</Text>
        ) : null}
        <Text style={styles.clipSound}>
          🎵 {item.soundName || "Original Sound"}
        </Text>
        <Text style={styles.clipViews}>
          ▶ {item.views || 0} views
        </Text>
      </View>
    </View>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [screen, setScreen] = useState("Home");
  const [clipTab, setClipTab] = useState("For You");

  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [clips, setClips] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [people, setPeople] = useState([]);
  const [messages, setMessages] = useState([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [caption, setCaption] = useState("");
  const [searchText, setSearchText] = useState("");
  const [chatText, setChatText] = useState("");
  const [commentText, setCommentText] = useState("");
  const [soundName, setSoundName] = useState("");
  const [hashtags, setHashtags] = useState("");

  const [selectedMedia, setSelectedMedia] = useState(null);
  const [contentType, setContentType] = useState("post");
  const [activeClip, setActiveClip] = useState(0);
  const [chatUser, setChatUser] = useState(null);
  const [commentItem, setCommentItem] = useState(null);
  const [privacy, setPrivacy] = useState(true);
  const [followingFeed, setFollowingFeed] = useState(false);

  const viewedClips = useRef(new Set());

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);

      if (currentUser) {
        try {
          await loadProfile(currentUser.uid);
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

  useEffect(() => {
    if (!user) return;

    const listeners = [];

    const subscriptions = [
      ["posts", setPosts],
      ["stories", setStories],
      ["clips", setClips]
    ];

    subscriptions.forEach(([collectionName, setter]) => {
      const q = query(
        collection(db, collectionName),
        orderBy("createdAt", "desc")
      );

      listeners.push(onSnapshot(q, snap => {
        setter(snap.docs.map(d => ({
          id: d.id,
          ...d.data()
        })));
      }, e => console.log(collectionName, e.message)));
    });

    const noticeQuery = query(
      collection(db, "notifications", user.uid, "items"),
      orderBy("createdAt", "desc")
    );

    listeners.push(onSnapshot(noticeQuery, snap => {
      setNotifications(snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      })));
    }));

    return () => listeners.forEach(fn => fn());
  }, [user]);

  async function register() {
    if (!name.trim() || !email.trim() || password.length < 6) {
      return Alert.alert(
        "માહિતી",
        "નામ, ઈમેઇલ અને ઓછામાં ઓછા 6 અક્ષરનો પાસવર્ડ લખો."
      );
    }

    try {
      setBusy(true);

      const result = await createUserWithEmailAndPassword(
        auth, email.trim(), password
      );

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
      await signInWithEmailAndPassword(
        auth, email.trim(), password
      );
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

    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      return Alert.alert(
        "પરવાનગી જરૂરી",
        "ફોટો અને વીડિયો પસંદ કરવાની પરવાનગી આપો."
      );
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsEditing: true,
      quality: 0.8,
      videoMaxDuration: type === "clip" ? 180 : 90
    });

    if (!result.canceled && result.assets?.length) {
      setSelectedMedia(result.assets[0]);
      setScreen("Create");
    }
  }

  async function uploadMedia(asset) {
    if (!asset?.uri) return {};

    const response = await fetch(asset.uri);
    const blob = await response.blob();

    const isVideo = asset.type === "video";
    const extension = isVideo ? "mp4" : "jpg";

    const path =
      `uploads/${user.uid}/${Date.now()}.${extension}`;

    const storageRef = ref(storage, path);

    await uploadBytes(storageRef, blob);

    const url = await getDownloadURL(storageRef);

    return {
      mediaUrl: url,
      mediaType: isVideo ? "video" : "image"
    };
  }

  async function createContent() {
    if (!selectedMedia) {
      return Alert.alert(
        "મીડિયા પસંદ કરો",
        "પહેલાં ફોટો અથવા વીડિયો પસંદ કરો."
      );
    }

    if (contentType === "clip" &&
        selectedMedia.type !== "video") {
      return Alert.alert("ભૂલ", "ApnaClips માટે વીડિયો પસંદ કરો.");
    }

    try {
      setBusy(true);

      const media = await uploadMedia(selectedMedia);

      const item = {
        uid: user.uid,
        userName: profile?.name || name || "User",
        caption: caption.trim(),
        ...media,
        likes: [],
        comments: [],
        savedBy: [],
        views: 0,
        soundName: soundName.trim() || "Original Sound",
        hashtags: hashtags
          .split(/[ ,]+/)
          .filter(Boolean)
          .map(x => x.replace(/^#/, "")),
        createdAt: serverTimestamp()
      };

      const target =
        contentType === "story" ? "stories" :
        contentType === "clip" ? "clips" : "posts";

      await addDoc(collection(db, target), item);

      setCaption("");
      setSoundName("");
      setHashtags("");
      setSelectedMedia(null);
      setScreen(contentType === "clip" ? "ApnaClips" : "Home");

      Alert.alert("સફળ", "તમારું કન્ટેન્ટ અપલોડ થયું.");
    } catch (e) {
      Alert.alert("અપલોડમાં ભૂલ", e.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleLike(item, type = "clips") {
    try {
      const liked = (item.likes || []).includes(user.uid);

      await updateDoc(doc(db, type, item.id), {
        likes: liked
          ? arrayRemove(user.uid)
          : arrayUnion(user.uid)
      });

      if (!liked && item.uid !== user.uid) {
        await addDoc(
          collection(db, "notifications", item.uid, "items"),
          {
            message: `${profile?.name || "કોઈએ"} તમારો વીડિયો Like કર્યો.`,
            from: user.uid,
            createdAt: serverTimestamp()
          }
        );
      }
    } catch (e) {
      Alert.alert("Like error", e.message);
    }
  }

  async function addComment() {
    if (!commentText.trim() || !commentItem) return;

    try {
      await updateDoc(
        doc(db, commentItem.type, commentItem.id),
        {
          comments: arrayUnion({
            uid: user.uid,
            name: profile?.name || "User",
            text: commentText.trim(),
            createdAt: Date.now()
          })
        }
      );

      setCommentText("");
      setCommentItem(null);
    } catch (e) {
      Alert.alert("Comment error", e.message);
    }
  }

  async function toggleSave(item, type = "clips") {
    try {
      const saved = (profile?.savedPosts || []).includes(item.id);

      await updateDoc(doc(db, type, item.id), {
        savedBy: saved
          ? arrayRemove(user.uid)
          : arrayUnion(user.uid)
      });

      await updateDoc(doc(db, "users", user.uid), {
        savedPosts: saved
          ? arrayRemove(item.id)
          : arrayUnion(item.id)
      });

      await loadProfile(user.uid);
    } catch (e) {
      Alert.alert("Save error", e.message);
    }
  }

  async function shareItem(item) {
    try {
      await Share.share({
        message:
          `જુઓ આ ApnaWorld વીડિયો!\n${item.caption || ""}\n${item.mediaUrl || ""}`
      });
    } catch (e) {
      console.log(e);
    }
  }

  async function followUser(person) {
    if (!person.uid || person.uid === user.uid) return;

    const following = profile?.following || [];
    const isFollowing = following.includes(person.uid);

    try {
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
    } catch (e) {
      Alert.alert("Follow error", e.message);
    }
  }

  async function followClipOwner(item) {
    if (item.uid === user.uid) return;

    const isFollowing =
      (profile?.following || []).includes(item.uid);

    const personSnap = await getDoc(doc(db, "users", item.uid));

    if (personSnap.exists()) {
      await followUser({
        uid: item.uid
      });
    }
  }

  async function searchPeople() {
    if (!searchText.trim()) return;

    try {
      const snap = await getDocs(collection(db, "users"));

      const filtered = snap.docs
        .map(d => ({ uid: d.id, ...d.data() }))
        .filter(p =>
          p.uid !== user.uid &&
          (
            (p.name || "").toLowerCase().includes(searchText.toLowerCase()) ||
            (p.city || "").toLowerCase().includes(searchText.toLowerCase()) ||
            (p.email || "").toLowerCase().includes(searchText.toLowerCase())
          )
        );

      setPeople(filtered);
    } catch (e) {
      Alert.alert("શોધમાં ભૂલ", e.message);
    }
  }

  async function toggleView(item) {
    if (viewedClips.current.has(item.id)) return;

    viewedClips.current.add(item.id);

    try {
      await updateDoc(doc(db, "clips", item.id), {
        views: increment(1)
      });
    } catch (e) {
      console.log(e.message);
    }
  }

  function openComments(item, type = "clips") {
    setCommentItem({ ...item, type });
  }

  const displayedClips = clips.filter(item => {
    if (clipTab === "Following") {
      return (profile?.following || []).includes(item.uid);
    }
    return true;
  });

  const feedClips = followingFeed
    ? displayedClips
    : displayedClips;

  useEffect(() => {
    if (screen === "ApnaClips" && feedClips[activeClip]) {
      toggleView(feedClips[activeClip]);
    }
  }, [screen, activeClip, clips.length, clipTab]);

  function PersonCard({ person }) {
    const isFollowing =
      (profile?.following || []).includes(person.uid);

    return (
      <View style={styles.personCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.postUser}>
            {person.name || "ApnaWorld User"}
          </Text>
          <Text style={styles.muted}>
            {person.city || "Global User"}
          </Text>
          <Text style={styles.muted}>
            {(person.followers || []).length} મિત્રો
          </Text>
        </View>

        <Btn
          title={isFollowing ? "જોડાણ દૂર કરો" : "જોડાઓ"}
          onPress={() => followUser(person)}
          secondary={isFollowing}
        />
      </View>
    );
  }

  function PostCard({ item, type = "posts" }) {
    const liked = (item.likes || []).includes(user.uid);

    return (
      <View style={styles.postCard}>
        <Text style={styles.postUser}>
          {item.userName || "ApnaWorld User"}
        </Text>
        {item.caption ? (
          <Text style={styles.caption}>{item.caption}</Text>
        ) : null}

        {item.mediaType === "video" ? (
          <PostVideo url={item.mediaUrl} />
        ) : (
          <Image
            source={{ uri: item.mediaUrl }}
            style={styles.postMedia}
          />
        )}

        <View style={styles.actions}>
          <TouchableOpacity onPress={() => toggleLike(item, type)}>
            <Text>{liked ? "❤️" : "🤍"} {(item.likes || []).length}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openComments(item, type)}>
            <Text>💬 {(item.comments || []).length}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => toggleSave(item, type)}>
            <Text>🔖 Save</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => shareItem(item)}>
            <Text>↗️ Share</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function PostVideo({ url }) {
    const player = useVideoPlayer(url, p => {
      p.loop = true;
    });

    return (
      <VideoView
        player={player}
        style={styles.postMedia}
        nativeControls
        contentFit="contain"
      />
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text>ApnaWorld શરૂ થઈ રહ્યું છે...</Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.authScreen}>
        <StatusBar barStyle="dark-content" />
        <Text style={styles.logo}>ApnaWorld</Text>
        <Text style={styles.tagline}>
          તમારી દુનિયા, તમારા મિત્રો
        </Text>

        <Input value={name} onChangeText={setName} placeholder="તમારું નામ" />
        <Input value={email} onChangeText={setEmail} placeholder="Email" />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password (6+)"
          secureTextEntry
        />
        <Input value={city} onChangeText={setCity} placeholder="શહેર" />

        <Btn
          title={busy ? "રાહ જુઓ..." : "નવું એકાઉન્ટ બનાવો"}
          onPress={register}
        />
        <Btn title="લોગિન કરો" onPress={login} secondary />
        {busy && <ActivityIndicator color={COLORS.primary} />}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {screen !== "ApnaClips" && (
        <View style={styles.header}>
          <Text style={styles.headerTitle}>ApnaWorld 🌍</Text>
        </View>
      )}

      {screen === "Home" && (
        <ScrollView>
          <View style={styles.storyRow}>
            <TouchableOpacity
              onPress={() => chooseMedia("story")}
              style={styles.storyAdd}
            >
              <Text style={styles.storyEmoji}>＋</Text>
              <Text>તમારી Story</Text>
            </TouchableOpacity>

            {stories.map(s => (
              <View key={s.id} style={styles.storyAdd}>
                {s.mediaUrl ? (
                  <Image
                    source={{ uri: s.mediaUrl }}
                    style={styles.storyImage}
                  />
                ) : <Text>🌟</Text>}
                <Text numberOfLines={1}>{s.userName}</Text>
              </View>
            ))}
          </View>

          <View style={styles.createRow}>
            <Btn title="＋ પોસ્ટ" onPress={() => chooseMedia("post")} />
            <Btn title="＋ ApnaClip" onPress={() => chooseMedia("clip")} secondary />
          </View>

          {posts.map(item => (
            <PostCard key={item.id} item={item} />
          ))}

          {!posts.length && (
            <Text style={styles.empty}>પહેલી પોસ્ટ કરો!</Text>
          )}
        </ScrollView>
      )}

      {screen === "ApnaClips" && (
        <View style={styles.clipsScreen}>
          <View style={styles.clipsHeader}>
            <TouchableOpacity onPress={() => setScreen("Home")}>
              <Text style={styles.backText}>‹ ApnaWorld</Text>
            </TouchableOpacity>

            <View style={styles.clipTabs}>
              <TouchableOpacity onPress={() => {
                setClipTab("Following");
                setActiveClip(0);
              }}>
                <Text style={[
                  styles.clipTabText,
                  clipTab === "Following" && styles.clipTabActive
                ]}>Following</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => {
                setClipTab("For You");
                setActiveClip(0);
              }}>
                <Text style={[
                  styles.clipTabText,
                  clipTab === "For You" && styles.clipTabActive
                ]}>For You</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => chooseMedia("clip")}>
              <Text style={styles.uploadText}>＋</Text>
            </TouchableOpacity>
          </View>

          {feedClips.length > 0 ? (
            <FlatList
              key={clipTab}
              data={feedClips}
              keyExtractor={item => item.id}
              pagingEnabled
              showsVerticalScrollIndicator={false}
              initialNumToRender={2}
              windowSize={3}
              onMomentumScrollEnd={event => {
                const index = Math.round(
                  event.nativeEvent.contentOffset.y / SCREEN_HEIGHT
                );
                setActiveClip(index);
              }}
              getItemLayout={(_, index) => ({
                length: SCREEN_HEIGHT,
                offset: SCREEN_HEIGHT * index,
                index
              })}
              renderItem={({ item, index }) => (
                <ClipPlayer
                  item={item}
                  active={index === activeClip}
                  liked={(item.likes || []).includes(user.uid)}
                  saved={(profile?.savedPosts || []).includes(item.id)}
                  isFollowing={(profile?.following || []).includes(item.uid)}
                  onLike={item => toggleLike(item, "clips")}
                  onComment={item => openComments(item, "clips")}
                  onShare={shareItem}
                  onSave={item => toggleSave(item, "clips")}
                  onFollow={followClipOwner}
                />
              )}
            />
          ) : (
            <View style={styles.center}>
              <Text style={styles.empty}>
                હજી વીડિયો ઉપલબ્ધ નથી.
              </Text>
              <Btn
                title="પહેલો ApnaClip અપલોડ કરો"
                onPress={() => chooseMedia("clip")}
              />
            </View>
          )}
        </View>
      )}

      {screen === "Create" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>
            {contentType === "clip" ? "નવો ApnaClip" :
              contentType === "story" ? "નવી Story" : "નવી પોસ્ટ"}
          </Text>

          {selectedMedia && (
            <View>
              {selectedMedia.type === "video" ? (
                <Text style={styles.muted}>વીડિયો પસંદ કર્યો છે ✓</Text>
              ) : (
                <Image
                  source={{ uri: selectedMedia.uri }}
                  style={styles.postMedia}
                />
              )}
            </View>
          )}

          <TextInput
            style={[styles.input, styles.multiline]}
            value={caption}
            onChangeText={setCaption}
            placeholder="તમારા વીડિયોની કેપ્શન લખો..."
            multiline
          />

          {contentType === "clip" && (
            <>
              <Input
                value={soundName}
                onChangeText={setSoundName}
                placeholder="Music / Sound Name"
              />
              <Input
                value={hashtags}
                onChangeText={setHashtags}
                placeholder="#Trending #ApnaWorld"
              />
            </>
          )}

          <Btn
            title="ફોટો / વીડિયો પસંદ કરો"
            onPress={() => chooseMedia(contentType)}
            secondary
          />

          <Btn
            title={busy ? "અપલોડ થઈ રહ્યું છે..." : "શેર કરો"}
            onPress={createContent}
          />

          {busy && <ActivityIndicator color={COLORS.primary} />}
        </ScrollView>
      )}

      {screen === "People" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>Global People 🌍</Text>

          <Input
            value={searchText}
            onChangeText={setSearchText}
            placeholder="નામ અથવા શહેર શોધો"
          />

          <Btn title="શોધો" onPress={searchPeople} />

          {people.map(person => (
            <PersonCard key={person.uid} person={person} />
          ))}

          {!people.length && (
            <Text style={styles.empty}>દુનિયાભરના લોકો શોધો.</Text>
          )}
        </ScrollView>
      )}

      {screen === "Notifications" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>Notifications 🔔</Text>

          {notifications.map(n => (
            <View key={n.id} style={styles.postCard}>
              <Text>{n.message || "નવી સૂચના"}</Text>
            </View>
          ))}

          {!notifications.length && (
            <Text style={styles.empty}>હજુ કોઈ સૂચના નથી.</Text>
          )}
        </ScrollView>
      )}

      {screen === "Profile" && (
        <ScrollView style={styles.page}>
          <Text style={styles.sectionTitle}>મારી પ્રોફાઇલ</Text>
          <Text style={styles.logoSmall}>ApnaWorld</Text>

          <Input value={name} onChangeText={setName} placeholder="નામ" />
          <Input value={city} onChangeText={setCity} placeholder="શહેર" />

          <Text style={styles.muted}>Email: {user.email}</Text>
          <Text style={styles.muted}>
            મારા મિત્રો: {(profile?.followers || []).length}
          </Text>
          <Text style={styles.muted}>
            હું જોડાયો છું: {(profile?.following || []).length}
          </Text>

          <TouchableOpacity
            style={styles.privacyRow}
            onPress={() => setPrivacy(!privacy)}
          >
            <Text>Private Account</Text>
            <Text>{privacy ? "🔒 ON" : "🌍 OFF"}</Text>
          </TouchableOpacity>

          <Btn
            title="પ્રોફાઇલ સાચવો"
            onPress={async () => {
              try {
                await updateDoc(doc(db, "users", user.uid), {
                  name: name.trim(),
                  city: city.trim(),
                  privateAccount: privacy
                });
                await loadProfile(user.uid);
                Alert.alert("સફળ", "પ્રોફાઇલ અપડેટ થઈ.");
              } catch (e) {
                Alert.alert("ભૂલ", e.message);
              }
            }}
          />

          <Text style={styles.sectionTitle}>મારી પોસ્ટ્સ</Text>

          {posts.filter(p => p.uid === user.uid).map(item => (
            <PostCard key={item.id} item={item} />
          ))}

          <Text style={styles.sectionTitle}>મારા ApnaClips</Text>

          {clips.filter(p => p.uid === user.uid).map(item => (
            <PostCard key={item.id} item={item} type="clips" />
          ))}

          <Btn title="લોગઆઉટ" onPress={logout} secondary />
        </ScrollView>
      )}

      {/* Comments popup */}
      <Modal
        visible={!!commentItem}
        animationType="slide"
        transparent
        onRequestClose={() => setCommentItem(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.commentBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.sectionTitle}>Comments</Text>
              <TouchableOpacity onPress={() => setCommentItem(null)}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }}>
              {(commentItem?.comments || []).map((c, i) => (
                <View key={i} style={styles.commentRow}>
                  <Text style={styles.postUser}>{c.name}</Text>
                  <Text>{c.text}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.chatInputRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                value={commentText}
                onChangeText={setCommentText}
                placeholder="કોમેન્ટ લખો..."
              />
              <Btn title="Send" onPress={addComment} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <View style={styles.nav}>
        {[
          ["Home", "🏠", "હોમ"],
          ["ApnaClips", "🎬", "Clips"],
          ["People", "🔎", "શોધો"],
          ["Notifications", "🔔", "સૂચના"],
          ["Profile", "👤", "પ્રોફાઇલ"]
        ].map(([s, icon, label]) => (
          <TouchableOpacity
            key={s}
            style={styles.navItem}
            onPress={() => {
              setScreen(s);
              if (s === "ApnaClips") setActiveClip(0);
            }}
          >
            <Text style={{ fontSize: 20 }}>{icon}</Text>
            <Text style={[
              styles.navText,
              screen === s && styles.activeNav
            ]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  authScreen: {
    flex: 1,
    justifyContent: "center",
    padding: 22,
    backgroundColor: COLORS.background
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20
  },
  logo: {
    fontSize: 36,
    fontWeight: "bold",
    color: COLORS.primary,
    textAlign: "center"
  },
  logoSmall: {
    fontSize: 25,
    fontWeight: "bold",
    color: COLORS.primary,
    marginVertical: 15
  },
  tagline: {
    textAlign: "center",
    color: COLORS.grey,
    marginBottom: 25
  },
  header: {
    padding: 15,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderColor: COLORS.border
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: "bold",
    color: COLORS.primary
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 13,
    marginBottom: 12,
    color: COLORS.dark
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: "top",
    marginTop: 15
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 5
  },
  secondaryButton: {
    backgroundColor: "#EDE7F6"
  },
  buttonText: {
    color: COLORS.white,
    fontWeight: "bold"
  },
  page: {
    padding: 14,
    flex: 1
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.dark,
    marginVertical: 12
  },
  storyRow: {
    flexDirection: "row",
    padding: 12,
    backgroundColor: COLORS.white
  },
  storyAdd: {
    width: 75,
    alignItems: "center",
    marginRight: 10
  },
  storyEmoji: {
    fontSize: 30,
    color: COLORS.primary,
    marginBottom: 5
  },
  storyImage: {
    width: 55,
    height: 55,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.primary
  },
  createRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 8
  },
  postCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    margin: 9,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  postUser: {
    fontWeight: "bold",
    fontSize: 16,
    color: COLORS.dark,
    marginBottom: 6
  },
  caption: {
    color: COLORS.dark,
    marginBottom: 10,
    fontSize: 15
  },
  postMedia: {
    width: "100%",
    height: 280,
    backgroundColor: "#222",
    borderRadius: 10,
    marginVertical: 8
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 12
  },
  empty: {
    textAlign: "center",
    color: COLORS.grey,
    padding: 25
  },
  personCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    marginVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 7
  },
  muted: {
    color: COLORS.grey,
    marginVertical: 3
  },
  privacyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 15,
    backgroundColor: COLORS.white,
    borderRadius: 10,
    marginVertical: 12
  },
  nav: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 7
  },
  navItem: {
    alignItems: "center",
    flex: 1
  },
  navText: {
    fontSize: 10,
    color: COLORS.grey,
    marginTop: 3
  },
  activeNav: {
    color: COLORS.primary,
    fontWeight: "bold"
  },
  clipsScreen: {
    flex: 1,
    backgroundColor: "#000"
  },
  clipsHeader: {
    height: 48,
    backgroundColor: "#000",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    zIndex: 10
  },
  backText: {
    color: COLORS.white,
    fontSize: 15
  },
  clipTabs: {
    flexDirection: "row",
    gap: 20
  },
  clipTabText: {
    color: "#AAAAAA",
    fontWeight: "bold",
    fontSize: 15
  },
  clipTabActive: {
    color: COLORS.white,
    textDecorationLine: "underline"
  },
  uploadText: {
    color: COLORS.white,
    fontSize: 26
  },
  clipPage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 130,
    backgroundColor: "#111"
  },
  fullVideo: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%"
  },
  clipTop: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    alignItems: "center"
  },
  clipBrand: {
    color: COLORS.white,
    fontWeight: "bold",
    fontSize: 19
  },
  clipFeed: {
    color: COLORS.white,
    marginTop: 8
  },
  clipRight: {
    position: "absolute",
    right: 10,
    bottom: 100,
    alignItems: "center",
    gap: 18
  },
  clipIcon: {
    fontSize: 28,
    textAlign: "center"
  },
  clipCount: {
    color: COLORS.white,
    fontSize: 11,
    textAlign: "center"
  },
  clipBottom: {
    position: "absolute",
    bottom: 20,
    left: 12,
    right: 85
  },
  clipUser: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8
  },
  clipCaption: {
    color: COLORS.white,
    fontSize: 14,
    marginBottom: 8
  },
  clipSound: {
    color: COLORS.white,
    fontSize: 13
  },
  clipViews: {
    color: "#DDD",
    marginTop: 6,
    fontSize: 12
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)"
  },
  commentBox: {
    height: "70%",
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 15
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  closeText: {
    fontSize: 22,
    padding: 8
  },
  commentRow: {
    padding: 12,
    borderBottomWidth: 1,
    borderColor: COLORS.border
  },
  chatInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8
  }
});
