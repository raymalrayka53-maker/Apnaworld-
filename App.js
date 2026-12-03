import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  Alert, ActivityIndicator, SafeAreaView, Image, Share, FlatList,
  Dimensions, Modal, StatusBar, KeyboardAvoidingView, Platform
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
  getFirestore, collection, doc, setDoc, getDoc, getDocs, addDoc,
  updateDoc, deleteDoc, onSnapshot, query, orderBy, where, limit,
  serverTimestamp, arrayUnion, arrayRemove, increment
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
} catch (error) {
  auth = getAuth(app);
}

const db = getFirestore(app);
const { height: H, width: W } = Dimensions.get("window");

const C = {
  blue: "#1877F2",
  orange: "#F28C28",
  ink: "#17202A",
  white: "#FFFFFF",
  bg: "#F7F9FC",
  grey: "#667085",
  line: "#E4E7EC",
  red: "#D92D20",
  pale: "#EAF2FF"
};

const clean = value => (value || "").toString().trim();
const errorText = error => error?.message || "Something went wrong. Please try again.";
const chatIdFor = (a, b) => [a, b].sort().join("_");

function Button({ title, onPress, secondary, disabled }) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={[
        s.button,
        secondary && s.buttonSecondary,
        disabled && { opacity: 0.55 }
      ]}
    >
      <Text style={[s.buttonText, secondary && { color: C.blue }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function Field({ value, onChangeText, placeholder, secureTextEntry, multiline }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#98A2B3"
      secureTextEntry={secureTextEntry}
      autoCapitalize="none"
      multiline={multiline}
      style={[s.input, multiline && s.multiline]}
    />
  );
}

function VideoItem({ url, style, controls = false }) {
  const player = useVideoPlayer(url, playerInstance => {
    playerInstance.loop = true;
  });

  return (
    <VideoView
      player={player}
      style={style}
      contentFit="cover"
      nativeControls={controls}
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

  const [posts, setPosts] = useState([]);
  const [stories, setStories] = useState([]);
  const [clips, setClips] = useState([]);
  const [people, setPeople] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [requests, setRequests] = useState([]);
  const [followingIds, setFollowingIds] = useState([]);
  const [blockedIds, setBlockedIds] = useState([]);
  const [chatList, setChatList] = useState([]);
  const [messages, setMessages] = useState([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [searchText, setSearchText] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [soundName, setSoundName] = useState("");
  const [chatText, setChatText] = useState("");
  const [commentText, setCommentText] = useState("");

  const [selectedMedia, setSelectedMedia] = useState(null);
  const [contentType, setContentType] = useState("post");
  const [commentItem, setCommentItem] = useState(null);
  const [chatUser, setChatUser] = useState(null);
  const [privacy, setPrivacy] = useState(true);
  const [clipTab, setClipTab] = useState("For You");
  const [activeClip, setActiveClip] = useState(0);

  const viewed = useRef(new Set());

  async function loadProfile(uid) {
    const snap = await getDoc(doc(db, "users", uid));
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
        privateAccount: true,
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, "users", uid), data);
    }

    setProfile(data);
    setName(data.name || "");
    setCity(data.city || "");
    setBio(data.bio || "");
    setPrivacy(data.privateAccount !== false);

    await setDoc(doc(db, "publicProfiles", uid), {
      uid,
      name: data.name || "",
      city: data.city || "",
      bio: data.bio || "",
      photoUrl: data.photoUrl || "",
      privateAccount: data.privateAccount !== false,
      updatedAt: serverTimestamp()
    }, { merge: true });
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async current => {
      setUser(current);

      if (current) {
        try {
          await loadProfile(current.uid);
        } catch (error) {
          Alert.alert("Profile error", errorText(error));
        }
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubscribers = [];

    const addFeed = (collectionName, setter) => {
      const feedQuery = query(
        collection(db, collectionName),
        orderBy("createdAt", "desc"),
        limit(100)
      );

      unsubscribers.push(
        onSnapshot(feedQuery, snapshot => {
          setter(snapshot.docs.map(item => ({
            id: item.id,
            ...item.data()
          })));
        }, error => console.log(collectionName, error.message))
      );
    };

    addFeed("posts", setPosts);
    addFeed("stories", setStories);
    addFeed("clips", setClips);

    const notificationQuery = query(
      collection(db, "notifications", user.uid, "items"),
      orderBy("createdAt", "desc"),
      limit(100)
    );

    unsubscribers.push(
      onSnapshot(notificationQuery, snapshot => {
        setNotifications(snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        })));
      })
    );

    const followQuery = query(
      collection(db, "follows"),
      where("followerUid", "==", user.uid)
    );

    unsubscribers.push(
      onSnapshot(followQuery, snapshot => {
        setFollowingIds(snapshot.docs.map(item => item.data().followingUid));
      })
    );

    const blockCollection = collection(db, "blocks", user.uid, "users");

    unsubscribers.push(
      onSnapshot(blockCollection, snapshot => {
        setBlockedIds(snapshot.docs.map(item => item.id));
      })
    );

    const requestCollection = collection(
      db, "followRequests", user.uid, "requests"
    );

    unsubscribers.push(
      onSnapshot(requestCollection, snapshot => {
        setRequests(snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        })));
      })
    );

    const chatQuery = query(
      collection(db, "chats"),
      where("members", "array-contains", user.uid),
      orderBy("updatedAt", "desc"),
      limit(50)
    );

    unsubscribers.push(
      onSnapshot(chatQuery, async snapshot => {
        const rows = await Promise.all(snapshot.docs.map(async item => {
          const data = item.data();
          const otherUid = (data.members || []).find(id => id !== user.uid);
          const otherProfile = otherUid
            ? await getDoc(doc(db, "publicProfiles", otherUid))
            : null;

          return {
            id: item.id,
            ...data,
            otherUid,
            other: otherProfile?.exists()
              ? otherProfile.data()
              : { uid: otherUid, name: "User" }
          };
        }));

        setChatList(rows);
      }, error => console.log("Chats:", error.message))
    );

    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, [user]);

  useEffect(() => {
    if (!user || !chatUser) {
      setMessages([]);
      return;
    }

    const id = chatIdFor(user.uid, chatUser.uid);
    const messageQuery = query(
      collection(db, "chats", id, "messages"),
      orderBy("createdAt", "asc"),
      limit(200)
    );

    return onSnapshot(
      messageQuery,
      snapshot => setMessages(snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }))),
      error => Alert.alert("Chat error", errorText(error))
    );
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
        privateAccount: true,
        createdAt: serverTimestamp()
      };

      await setDoc(doc(db, "users", result.user.uid), data);

      await setDoc(doc(db, "publicProfiles", result.user.uid), {
        uid: result.user.uid,
        name: data.name,
        city: data.city,
        bio: "",
        photoUrl: "",
        privateAccount: true,
        updatedAt: serverTimestamp()
      });

      setProfile(data);
    } catch (error) {
      Alert.alert("Registration error", errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    try {
      setBusy(true);
      await signInWithEmailAndPassword(auth, clean(email), password);
    } catch (error) {
      Alert.alert("Login error", errorText(error));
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
        "Permission required",
        "Allow photo and video access to select media."
      );
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsEditing: type !== "clip",
      quality: 0.85,
      videoMaxDuration: type === "clip" ? 180 : 90
    });

    if (!result.canceled && result.assets?.[0]) {
      setSelectedMedia(result.assets[0]);
      setScreen("Create");
    }
  }

  async function uploadToCloudinary(asset) {
    if (!asset?.uri) {
      throw new Error("Please select a photo or video.");
    }

    const isVideo = asset.type === "video";
    const form = new FormData();

    form.append("file", {
      uri: asset.uri,
      name: asset.fileName ||
        `apnaworld_${Date.now()}.${isVideo ? "mp4" : "jpg"}`,
      type: asset.mimeType || (isVideo ? "video/mp4" : "image/jpeg")
    });

    form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const endpoint =
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;

    const response = await fetch(endpoint, {
      method: "POST",
      body: form
    });

    const result = await response.json();

    if (!response.ok || !result.secure_url) {
      throw new Error(
        result.error?.message ||
        "Cloudinary upload failed. Check the unsigned preset settings."
      );
    }

    return {
      mediaUrl: result.secure_url,
      mediaType: result.resource_type === "video" ? "video" : "image"
    };
  }

  async function createContent() {
    if (!selectedMedia) {
      return Alert.alert("Select media", "Choose a photo or video first.");
    }

    if (contentType === "clip" && selectedMedia.type !== "video") {
      return Alert.alert("Video required", "ApnaClips only accepts videos.");
    }

    try {
      setBusy(true);

      const media = await uploadToCloudinary(selectedMedia);

      const item = {
        uid: user.uid,
        userName: profile?.name || name || "User",
        caption: clean(caption),
        ...media,
        likes: [],
        comments: [],
        savedBy: [],
        views: 0,
        soundName: clean(soundName) || "Original Sound",
        hashtags: hashtags.split(/[ ,]+/)
          .filter(Boolean)
          .map(tag => tag.replace(/^#/, "")),
        createdAt: serverTimestamp()
      };

      const target = contentType === "story"
        ? "stories"
        : contentType === "clip"
          ? "clips"
          : "posts";

      await addDoc(collection(db, target), item);

      setCaption("");
      setSoundName("");
      setHashtags("");
      setSelectedMedia(null);
      setScreen(contentType === "clip" ? "ApnaClips" : "Home");

      Alert.alert("Published", "Your content is now on ApnaWorld.");
    } catch (error) {
      Alert.alert("Upload error", errorText(error));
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
        likes: liked
          ? arrayRemove(user.uid)
          : arrayUnion(user.uid)
      });

      if (!liked) {
        await notify(
          item.uid,
          `${profile?.name || "Someone"} liked your ${type === "clips" ? "clip" : "post"}.`
        );
      }
    } catch (error) {
      Alert.alert("Like error", errorText(error));
    }
  }

  function openComments(item, type) {
    setCommentItem({ ...item, type });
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

      await notify(
        commentItem.uid,
        `${profile?.name || "Someone"} commented on your content.`
      );

      setCommentText("");
      setCommentItem(null);
    } catch (error) {
      Alert.alert("Comment error", errorText(error));
    }
  }

  async function toggleSave(item, type) {
    try {
      const saved = (item.savedBy || []).includes(user.uid);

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
    } catch (error) {
      Alert.alert("Save error", errorText(error));
    }
  }

  async function shareItem(item) {
    try {
      await Share.share({
        message: `See this on ApnaWorld: ${item.caption || ""}\n${item.mediaUrl || ""}`
      });
    } catch (error) {
      console.log(error);
    }
  }

  async function followUser(person) {
    if (!person?.uid || person.uid === user.uid) return;

    if (blockedIds.includes(person.uid)) {
      return Alert.alert(
        "Blocked",
        "Unblock this account before following."
      );
    }

    const edgeId = `${user.uid}_${person.uid}`;

    try {
      if (followingIds.includes(person.uid)) {
        await deleteDoc(doc(db, "follows", edgeId));
        await notify(
          person.uid,
          `${profile?.name || "Someone"} unfollowed you.`
        );
      } else if (person.privateAccount) {
        await setDoc(
          doc(db, "followRequests", person.uid, "requests", user.uid),
          {
            fromUid: user.uid,
            fromName: profile?.name || "User",
            createdAt: serverTimestamp()
          }
        );

        await notify(
          person.uid,
          `${profile?.name || "Someone"} requested to follow you.`
        );

        Alert.alert("Request sent", "Your follow request has been sent.");
      } else {
        await setDoc(doc(db, "follows", edgeId), {
          followerUid: user.uid,
          followingUid: person.uid,
          createdAt: serverTimestamp()
        });

        await notify(
          person.uid,
          `${profile?.name || "Someone"} started following you.`
        );
      }
    } catch (error) {
      Alert.alert("Follow error", errorText(error));
    }
  }

  async function acceptRequest(request) {
    try {
      await setDoc(
        doc(db, "follows", `${request.fromUid}_${user.uid}`),
        {
          followerUid: request.fromUid,
          followingUid: user.uid,
          createdAt: serverTimestamp()
        }
      );

      await deleteDoc(
        doc(db, "followRequests", user.uid, "requests", request.id)
      );

      await notify(
        request.fromUid,
        `${profile?.name || "Someone"} accepted your follow request.`
      );
    } catch (error) {
      Alert.alert("Request error", errorText(error));
    }
  }

  async function rejectRequest(request) {
    try {
      await deleteDoc(
        doc(db, "followRequests", user.uid, "requests", request.id)
      );
    } catch (error) {
      Alert.alert("Request error", errorText(error));
    }
  }

  async function searchPeople() {
    if (!clean(searchText)) {
      setPeople([]);
      return;
    }

    try {
      const snapshot = await getDocs(
        query(collection(db, "publicProfiles"), limit(300))
      );

      const term = clean(searchText).toLowerCase();

      const rows = snapshot.docs
        .map(item => ({ uid: item.id, ...item.data() }))
        .filter(person =>
          person.uid !== user.uid &&
          !blockedIds.includes(person.uid) &&
          (`${person.name || ""} ${person.city || ""} ${person.bio || ""}`)
            .toLowerCase().includes(term)
        );

      setPeople(rows);
    } catch (error) {
      Alert.alert("Search error", errorText(error));
    }
  }

  async function blockUser(person) {
    if (!person?.uid || person.uid === user.uid) return;

    Alert.alert(
      "Block account",
      `Block ${person.name || "this user"}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Block",
          style: "destructive",
          onPress: async () => {
            try {
              await setDoc(
                doc(db, "blocks", user.uid, "users", person.uid),
                {
                  uid: person.uid,
                  createdAt: serverTimestamp()
                }
              );

              await deleteDoc(
                doc(db, "follows", `${user.uid}_${person.uid}`)
              ).catch(() => {});

              await deleteDoc(
                doc(db, "follows", `${person.uid}_${user.uid}`)
              ).catch(() => {});

              setPeople(previous =>
                previous.filter(item => item.uid !== person.uid)
              );

              Alert.alert("Blocked", "This account has been blocked.");
            } catch (error) {
              Alert.alert("Block error", errorText(error));
            }
          }
        }
      ]
    );
  }

  async function unblockUser(uid) {
    try {
      await deleteDoc(doc(db, "blocks", user.uid, "users", uid));
      Alert.alert("Unblocked", "Account unblocked.");
    } catch (error) {
      Alert.alert("Unblock error", errorText(error));
    }
  }

  async function reportUser(person) {
    Alert.alert(
      "Report account",
      "Submit a report for review?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Report",
          style: "destructive",
          onPress: async () => {
            try {
              await addDoc(collection(db, "reports"), {
                reporterUid: user.uid,
                reportedUid: person.uid,
                reason: "User report",
                status: "open",
                createdAt: serverTimestamp()
              });

              Alert.alert(
                "Report submitted",
                "Thank you. Your report has been submitted."
              );
            } catch (error) {
              Alert.alert("Report error", errorText(error));
            }
          }
        }
      ]
    );
  }

  async function openChat(person) {
    if (!person?.uid || person.uid === user.uid) return;

    if (blockedIds.includes(person.uid)) {
      return Alert.alert(
        "Unavailable",
        "Unblock this account to message them."
      );
    }

    const id = chatIdFor(user.uid, person.uid);

    try {
      const snapshot = await getDoc(doc(db, "chats", id));

      if (!snapshot.exists()) {
        await setDoc(doc(db, "chats", id), {
          members: [user.uid, person.uid],
          updatedAt: serverTimestamp(),
          lastMessage: ""
        });
      }

      setChatUser(person);
      setScreen("Chat");
    } catch (error) {
      Alert.alert("Chat error", errorText(error));
    }
  }
