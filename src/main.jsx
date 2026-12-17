import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { api, hasApi } from "./api";
import {
  ArrowUpRight,
  CalendarDays,
  Menu,
  X,
  UserRound,
  ShieldCheck,
  Plus,
  Trash2,
  LogOut,
  Newspaper,
  MapPin,
  Clock,
  Smartphone,
} from "lucide-react";
import "./style.css";
const DEMO_ADMIN_EMAIL = "admin@bush.demo";

const heroImages = [
  { src: "/bush-building.png", position: "center 57%" },
  { src: "/hero/hero-1.webp", position: "center 30%" },
  { src: "/hero/hero-2.webp", position: "center 15%" },
  { src: "/hero/hero-3.webp", position: "center 35%" },
  { src: "/hero/hero-4.webp", position: "center 20%" },
];

const avatarPresets = [
  { id: "orange", emoji: "🔥", className: "avatar-orange" },
  { id: "blue", emoji: "🌊", className: "avatar-blue" },
  { id: "green", emoji: "🌱", className: "avatar-green" },
  { id: "pink", emoji: "🎮", className: "avatar-pink" },
  { id: "purple", emoji: "🎧", className: "avatar-purple" },
  { id: "yellow", emoji: "⚡", className: "avatar-yellow" },
];

const rooms = [
  ["Gaming room", "Spill sammen, utfordre venner og bli kjent med nye folk."],
  ["Spillhall", "Bordspill, konkurranser og aktiviteter som skjer spontant."],
  ["Kinohall", "Film, arrangementer og felles opplevelser på storskjerm."],
  ["Mini-kafé", "Ta en pause, prat med folk og få deg noe godt."],
  ["Musikkrom", "Jam, lag musikk og utforsk lyden sammen."],
  ["Instrumentrom", "Prøv instrumenter og lær i ditt eget tempo."],
];


const initialPosts = [
  {
    id: "seed-1",
    title: "Velkommen til BUSH!",
    body: "Et sted å henge, prøve nye ting og møte folk. Vi sees på Holmlia!",
    created_at: new Date().toISOString(),
    author: "BUSH",
  },
  {
    id: "seed-2",
    title: "Hva skjer denne uka?",
    body: "Sjekk aktivitetsoversikten og bli med på det som skjer i klubben.",
    created_at: new Date().toISOString(),
    author: "BUSH",
  },
];
const initialEvents = [
  {
    id: "seed-e1",
    title: "Gaming-kveld",
    room: "Gaming room",
    event_date: "2026-12-04",
    event_time: "18:00",
  },
  {
    id: "seed-e2",
    title: "Film og snacks",
    room: "Kinohall",
    event_date: "2026-12-05",
    event_time: "19:00",
  },
  {
    id: "seed-e3",
    title: "Åpen jam",
    room: "Musikkrom",
    event_date: "2026-12-06",
    event_time: "17:00",
  },
];
const getLocal = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
};
function ageFromBirthDate(birthDateStr) {
  if (!birthDateStr) return null;
  const birth = new Date(birthDateStr);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthdayThisYear =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthdayThisYear) age -= 1;
  return age;
}
function App() {
  const [page, setPage] = useState("home"),
    [user, setUser] = useState(null),
    [modal, setModal] = useState(""),
    [room, setRoom] = useState(null),
    [mobileMenu, setMobileMenu] = useState(false),
    [toast, setToast] = useState(""),
    [authMode, setAuthMode] = useState("login");
  const [posts, setPosts] = useState(() =>
      getLocal("bush_posts", initialPosts),
    ),
    [events, setEvents] = useState(() =>
      getLocal("bush_events", initialEvents),
    ),
    [bookings, setBookings] = useState(() => getLocal("bush_bookings", []));
  const [attendanceCounts, setAttendanceCounts] = useState({}),
    [rosterOpenId, setRosterOpenId] = useState(null),
    [roster, setRoster] = useState([]);
  const [email, setEmail] = useState(hasApi ? "" : "admin@bush.demo"),
    [password, setPassword] = useState(hasApi ? "" : "demo1234"),
    [fullName, setFullName] = useState(""),
    [birthDate, setBirthDate] = useState(""),
    [phone, setPhone] = useState(""),
    [guardianName, setGuardianName] = useState(""),
    [guardianPhone, setGuardianPhone] = useState(""),
    [guardianConsent, setGuardianConsent] = useState(false),
    [postTitle, setPostTitle] = useState(""),
    [postBody, setPostBody] = useState(""),
    [eventTitle, setEventTitle] = useState(""),
    [eventRoom, setEventRoom] = useState(rooms[0][0]),
    [eventDate, setEventDate] = useState("2026-12-10"),
    [eventTime, setEventTime] = useState("18:00");
  const [showSplash, setShowSplash] = useState(true),
    [splashExiting, setSplashExiting] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0),
    [heroParallax, setHeroParallax] = useState({ x: 0, y: 0 });
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [avatarId, setAvatarId] = useState(null);
  const [loginSplash, setLoginSplash] = useState(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [adminStats, setAdminStats] = useState({
    memberCount: 0,
    members: [],
    popularActivities: [],
  });
  const isAdmin = user?.role === "admin";
  const signupAge = ageFromBirthDate(birthDate);
  const signupIsMinor = signupAge !== null && signupAge < 18;
  const say = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2800);
  };
  useEffect(() => {
    document.body.classList.add("loaded");
  }, []);
  useEffect(() => {
    const showFor = 450;
    const t1 = setTimeout(() => setSplashExiting(true), showFor);
    const t2 = setTimeout(() => setShowSplash(false), showFor + 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);
  useEffect(() => {
    if (!user) return;
    let timer;
    function reset() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        signOut();
        say("Du ble logget ut etter 1 minutt uten aktivitet");
      }, 60000);
    }
    const idleEvents = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    idleEvents.forEach((ev) => window.addEventListener(ev, reset));
    reset();
    return () => {
      clearTimeout(timer);
      idleEvents.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [user]);
  useEffect(() => {
    if (!user?.email) {
      setAvatarId(null);
      return;
    }
    setAvatarId(localStorage.getItem(`bush_avatar:${user.email}`) || null);
  }, [user?.email]);
  function chooseAvatar(id) {
    setAvatarId(id);
    if (user?.email) localStorage.setItem(`bush_avatar:${user.email}`, id);
  }
  function askConfirm(message, onConfirm) {
    setConfirmState({ message, onConfirm });
    setModal("confirm");
  }
  function closeConfirm() {
    setConfirmState(null);
    setModal("");
  }
  async function runConfirm() {
    const action = confirmState?.onConfirm;
    closeConfirm();
    if (action) await action();
  }
  async function loadAdminStats() {
    if (!hasApi) return;
    try {
      setAdminStats(await api.getAdminStats());
    } catch {
      // dashboard stats are a nice-to-have; ignore failures here
    }
  }
  useEffect(() => {
    if (isAdmin) loadAdminStats();
  }, [isAdmin]);
  function runLoginSplash(name, onDone) {
    const showFor = 450;
    setLoginSplash({ name, exiting: false });
    setTimeout(() => {
      setLoginSplash((s) => (s ? { ...s, exiting: true } : s));
    }, showFor);
    setTimeout(() => {
      setLoginSplash(null);
      onDone();
    }, showFor + 650);
  }
  useEffect(() => {
    const id = setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroImages.length);
    }, 4500);
    return () => clearInterval(id);
  }, []);
  function handleHeroMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setHeroParallax({ x: x * -16, y: y * -12 });
  }
  function handleHeroMouseLeave() {
    setHeroParallax({ x: 0, y: 0 });
  }
  function handleGlowMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }
  const roomTrackRef = useRef(null);
  const roomCardEls = useRef([]);
  const roomDrag = useRef({
    pointerId: null,
    startX: 0,
    history: [],
    moved: false,
    downIndex: null,
  });
  const [roomActive, setRoomActive] = useState(0);
  const [roomStep, setRoomStep] = useState(320);
  const [roomsInView, setRoomsInView] = useState(false);
  const roomsCarouselRef = useRef(null);
  const roomAutoTimer = useRef(null);
  function startRoomAuto() {
    clearInterval(roomAutoTimer.current);
    roomAutoTimer.current = setInterval(() => {
      if (roomDrag.current.pointerId !== null) return;
      setRoomActive((prev) => (prev + 1) % rooms.length);
    }, 4000);
  }
  useEffect(() => {
    startRoomAuto();
    return () => clearInterval(roomAutoTimer.current);
  }, []);
  function roomDiff(i) {
    const n = rooms.length;
    let diff = (((i - roomActive) % n) + n) % n;
    if (diff > n / 2) diff -= n;
    return diff;
  }
  function paintRoomCards(dragPx) {
    rooms.forEach((_, i) => {
      const el = roomCardEls.current[i];
      if (!el) return;
      const diff = roomDiff(i);
      const dist = Math.abs(diff + dragPx / roomStep);
      const opacity = Math.max(0.2, 1 - dist * 0.65);
      const scale = Math.max(0.78, 1 - Math.min(dist, 1) * 0.14);
      el.style.transform = `translateX(calc(-50% + ${diff * roomStep + dragPx}px)) scale(${scale})`;
      el.style.opacity = opacity;
      el.classList.toggle("active", dist < 0.5);
    });
  }
  function setRoomTransition(on) {
    rooms.forEach((_, i) => {
      const el = roomCardEls.current[i];
      if (!el) return;
      el.style.transition = on
        ? "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s"
        : "none";
    });
  }
  useEffect(() => {
    paintRoomCards(0);
  }, [roomActive, roomStep]);
  useEffect(() => {
    function measure() {
      const card = roomTrackRef.current?.querySelector(".room-card");
      if (!card) return;
      setRoomStep(card.offsetWidth + 18);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useEffect(() => {
    const el = roomsCarouselRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setRoomsInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  function roomPointerDown(e) {
    const state = roomDrag.current;
    state.pointerId = e.pointerId;
    state.startX = e.clientX;
    state.history = [{ x: e.clientX, t: performance.now() }];
    state.moved = false;
    const slideEl = e.target.closest(".room-carousel-slide");
    state.downIndex = slideEl ? Number(slideEl.dataset.index) : null;
    setRoomTransition(false);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function roomPointerMove(e) {
    const state = roomDrag.current;
    if (state.pointerId !== e.pointerId) return;
    const now = performance.now();
    state.history.push({ x: e.clientX, t: now });
    while (state.history.length > 2 && now - state.history[0].t > 100) {
      state.history.shift();
    }
    const dx = e.clientX - state.startX;
    if (Math.abs(dx) > 4) state.moved = true;
    paintRoomCards(dx);
  }
  function roomPointerEnd(e) {
    const state = roomDrag.current;
    if (state.pointerId !== e.pointerId) return;
    state.pointerId = null;
    setRoomTransition(true);
    if (!state.moved) {
      paintRoomCards(0);
      if (state.downIndex !== null) roomCardClick(state.downIndex);
      return;
    }
    const totalDx = e.clientX - state.startX;
    const first = state.history[0];
    const last = state.history[state.history.length - 1];
    const dt = Math.max(1, last.t - first.t);
    const velocity = (last.x - first.x) / dt;
    const projected = totalDx + velocity * 180;
    const steps = Math.round(projected / roomStep);
    if (steps === 0) {
      paintRoomCards(0);
      return;
    }
    const n = rooms.length;
    setRoomActive((prev) => (((prev - steps) % n) + n) % n);
    startRoomAuto();
  }
  const roomWheel = useRef({ dx: 0, lastT: 0, velocity: 0, timer: null });
  function roomWheelMove(e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const state = roomWheel.current;
    const now = performance.now();
    const dt = Math.max(1, now - (state.lastT || now));
    state.velocity = -e.deltaX / dt;
    state.lastT = now;
    state.dx -= e.deltaX;
    setRoomTransition(false);
    paintRoomCards(state.dx);
    clearTimeout(state.timer);
    state.timer = setTimeout(() => {
      const totalDx = state.dx;
      const velocityFinal = state.velocity;
      setRoomTransition(true);
      state.dx = 0;
      state.velocity = 0;
      const projected = totalDx + velocityFinal * 180;
      const steps = Math.round(projected / roomStep);
      if (steps === 0) {
        paintRoomCards(0);
        return;
      }
      const n = rooms.length;
      setRoomActive((prev) => (((prev - steps) % n) + n) % n);
      startRoomAuto();
    }, 140);
  }
  function roomCardClick(i) {
    if (i !== roomActive) {
      setRoomActive(i);
      startRoomAuto();
      return;
    }
    setRoom({ title: rooms[i][0], desc: rooms[i][1] });
    go("room");
  }
  useEffect(() => {
    localStorage.setItem("bush_posts", JSON.stringify(posts));
  }, [posts]);
  useEffect(() => {
    localStorage.setItem("bush_events", JSON.stringify(events));
  }, [events]);
  useEffect(() => {
    localStorage.setItem("bush_bookings", JSON.stringify(bookings));
  }, [bookings]);
  async function loadAttendanceCounts() {
    if (!hasApi) return;
    try {
      const data = await api.getAttendanceCounts();
      const map = {};
      data.forEach((c) => {
        map[c.activity_id] = c.attendee_count;
      });
      setAttendanceCounts(map);
    } catch {
      // attendance counts are a nice-to-have; ignore failures here
    }
  }
  useEffect(() => {
    if (!hasApi) return;
    (async () => {
      try {
        setPosts(await api.getNews());
        setEvents(await api.getActivities());
        loadAttendanceCounts();
      } catch (err) {
        say(err.message || "Kunne ikke laste data fra serveren");
      }
      try {
        const { user: me } = await api.me();
        setUser({
          id: me.id,
          email: me.email,
          name: me.full_name || me.email.split("@")[0],
          role: me.role,
          phone: me.phone,
          birthDate: me.birth_date,
        });
        setBookings(await api.getMyBookings());
      } catch {
        // not logged in — stay on the public pages
      }
    })();
  }, []);

function resetSignupFields() {
  setFullName("");
  setBirthDate("");
  setPhone("");
  setGuardianName("");
  setGuardianPhone("");
  setGuardianConsent(false);
}

async function authSubmit(e) {
  e.preventDefault();

  if (authMode === "login" && Date.now() < lockedUntil) {
    const seconds = Math.ceil((lockedUntil - Date.now()) / 1000);
    say(`For mange mislykkede forsøk. Prøv igjen om ${seconds}s.`);
    return;
  }

  function loginSuccess(name) {
    setLoginAttempts(0);
    setLockedUntil(0);
    setModal("");
    runLoginSplash(name, () => setPage("profile"));
  }

  function loginFailed() {
    setLoginAttempts((n) => {
      const next = n + 1;
      if (next >= 4) {
        setLockedUntil(Date.now() + 30000);
        return 0;
      }
      return next;
    });
  }

  if (hasApi) {
    try {
      let result;

      if (authMode === "signup") {
        if (!fullName.trim() || !birthDate || !phone.trim()) {
          say("Fyll ut fullt navn, fødselsdato og telefonnummer");
          return;
        }
        if (signupIsMinor && (!guardianName.trim() || !guardianPhone.trim() || !guardianConsent)) {
          say(
            "Siden medlemmet er under 18 år må foresatt sitt navn, telefon og digitale samtykke fylles ut",
          );
          return;
        }
        result = await api.signup({
          email,
          password,
          full_name: fullName.trim(),
          birth_date: birthDate,
          phone: phone.trim(),
          guardian_name: signupIsMinor ? guardianName.trim() : null,
          guardian_phone: signupIsMinor ? guardianPhone.trim() : null,
          guardian_consent: signupIsMinor ? guardianConsent : false,
        });
        resetSignupFields();
        say("Konto opprettet og du er logget inn.");
      } else {
        result = await api.login(email, password);
      }

      const u = result.user;
      const name = u.full_name || u.email.split("@")[0];
      setUser({
        id: u.id,
        email: u.email,
        name,
        role: u.role,
        phone: u.phone,
        birthDate: u.birth_date,
      });
      setBookings(await api.getMyBookings().catch(() => []));

      loginSuccess(name);
      if (authMode === "login") say("Logget inn");
      return;
    } catch (err) {
      if (authMode === "login") loginFailed();
      say(err.message || "Innlogging feilet");
      return;
    }
  }

  if (
    authMode === "login" &&
    email === "admin@bush.demo" &&
    password === "demo1234"
  ) {
    const demoAdmin = {
      email: "admin@bush.demo",
      name: "Demo-admin",
      role: "admin",
    };

    localStorage.setItem("bush_demo_user", JSON.stringify(demoAdmin));
    setUser(demoAdmin);
    loginSuccess(demoAdmin.name);
    say("Logget inn som demo-admin");
  } else if (authMode === "signup") {
    const name = fullName.trim() || email.split("@")[0];
    setUser({ email, name, role: "member" });
    resetSignupFields();
    loginSuccess(name);
    say("Demo-medlemskonto opprettet");
  } else {
    loginFailed();
    say("Feil e-post eller passord");
  }
}

  async function signOut() {
    if (hasApi) await api.logout().catch(() => {});
    setUser(null);
    setPage("home");
    say("Du er logget ut");
  }
  async function publishPost(e) {
    e.preventDefault();
    if (!isAdmin || !postTitle.trim() || !postBody.trim()) return;
    if (hasApi) {
      try {
        const post = await api.createNews(postTitle.trim(), postBody.trim());
        setPosts([post, ...posts]);
      } catch (err) {
        say("Kunne ikke lagre innlegget: " + err.message);
        return;
      }
    } else {
      const newPost = {
        id: crypto.randomUUID(),
        title: postTitle.trim(),
        body: postBody.trim(),
        created_at: new Date().toISOString(),
        author: user.name || "Admin",
        published: true,
      };
      setPosts([newPost, ...posts]);
    }
    setPostTitle("");
    setPostBody("");
    setShowPostForm(false);
    say("Innlegget er publisert og vises under Nyheter");
  }
  async function removePost(post) {
    if (!isAdmin) return;
    if (hasApi && !String(post.id).startsWith("seed-")) {
      try {
        await api.deleteNews(post.id);
      } catch (err) {
        say("Sletting feilet: " + err.message);
        return;
      }
    }
    setPosts(posts.filter((p) => p.id !== post.id));
    say("Innlegg slettet");
  }
  function createEvent(e) {
    e.preventDefault();
    if (!isAdmin || !eventTitle.trim()) return;
    askConfirm(
      `Publisere aktiviteten «${eventTitle.trim()}»?`,
      doCreateEvent,
    );
  }
  async function doCreateEvent() {
    if (hasApi) {
      try {
        const activity = await api.createActivity({
          title: eventTitle.trim(),
          room: eventRoom,
          event_date: eventDate,
          event_time: eventTime,
        });
        setEvents([...events, activity]);
      } catch (err) {
        say("Kunne ikke lagre aktiviteten: " + err.message);
        return;
      }
    } else {
      const item = {
        id: crypto.randomUUID(),
        title: eventTitle.trim(),
        room: eventRoom,
        event_date: eventDate,
        event_time: eventTime,
      };
      setEvents([...events, item]);
    }
    setEventTitle("");
    setShowEventForm(false);
    say("Aktiviteten er publisert");
  }
  function deleteEvent(ev) {
    if (!isAdmin) return;
    askConfirm(`Slette aktiviteten «${ev.title}»?`, () => doDeleteEvent(ev));
  }
  async function doDeleteEvent(ev) {
    if (hasApi && !String(ev.id).startsWith("seed-")) {
      try {
        await api.deleteActivity(ev.id);
      } catch (err) {
        say("Sletting feilet: " + err.message);
        return;
      }
    }
    setEvents(events.filter((x) => x.id !== ev.id));
    say("Aktivitet fjernet");
  }
  async function book(ev) {
    if (!user) {
      setModal("auth");
      return;
    }
    if (bookings.includes(ev.id)) {
      say("Du er allerede påmeldt denne aktiviteten");
      return;
    }
    if (hasApi && user.id) {
      try {
        await api.book(ev.id);
      } catch (err) {
        say("Booking feilet: " + err.message);
        return;
      }
    }
    setBookings([...bookings, ev.id]);
    if (hasApi)
      setAttendanceCounts((prev) => ({
        ...prev,
        [ev.id]: (prev[ev.id] || 0) + 1,
      }));
    say("Du er påmeldt: " + ev.title);
  }
  async function toggleRoster(ev) {
    if (!hasApi || !isAdmin) return;
    if (rosterOpenId === ev.id) {
      setRosterOpenId(null);
      return;
    }
    try {
      const data = await api.getRoster(ev.id);
      setRoster(data || []);
      setRosterOpenId(ev.id);
    } catch (err) {
      say("Kunne ikke hente påmeldte: " + err.message);
    }
  }
  const topActivity =
    adminStats.popularActivities.find((a) => Number(a.attendee_count) > 0) ||
    null;
  const nav = [
    ["Hjem", "home"],
    ["Aktiviteter", "activities"],
    ["Nyheter", "news"],
    ["Bli medlem", "join"],
  ];
  const go = (target) => {
    setPage(target);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <>
      {showSplash && (
        <div className={`splash-half splash-left${splashExiting ? " splash-exit" : ""}`}>
          <div className="splash-inner">
            <img src="/bush-logo.png" alt="BUSH" className="splash-logo" />
          </div>
        </div>
      )}
      {showSplash && (
        <div className={`splash-half splash-right${splashExiting ? " splash-exit" : ""}`}>
          <div className="splash-inner">
            <img src="/bush-logo.png" alt="BUSH" className="splash-logo" />
          </div>
        </div>
      )}
      {loginSplash && (
        <div className={`splash-half splash-left${loginSplash.exiting ? " splash-exit" : ""}`}>
          <div className="splash-inner">
            <div className="splash-greeting">Hei {loginSplash.name.split(" ")[0]}</div>
          </div>
        </div>
      )}
      {loginSplash && (
        <div className={`splash-half splash-right${loginSplash.exiting ? " splash-exit" : ""}`}>
          <div className="splash-inner">
            <div className="splash-greeting">Hei {loginSplash.name.split(" ")[0]}</div>
          </div>
        </div>
      )}
      <div className={`site-header${page === "home" ? " overlay" : ""}`}>
        <div className="intro">
          <div className="intro-mark">B</div>
          <span>BUSH · HOLMLIA</span>
        </div>
        <header className="nav">
          <a className="brand" onClick={() => go("home")}>
            <img src="/bush-logo.png" alt="BUSH" />
          </a>
          <nav>
            {nav.map(([label, id]) => (
              <button key={id} onClick={() => go(id)}>
                {label}
              </button>
            ))}
          </nav>
          <div className="nav-right">
            <button
              className="profile-button"
              onClick={() => (user ? go("profile") : setModal("auth"))}
            >
              <UserRound size={17} />
              {!user && <span>Logg inn</span>}
              {user && <span>{user.name.split(" ")[0]}</span>}
            </button>
            <button
              className="menu-toggle"
              aria-label="Åpne meny"
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              {mobileMenu ? <X /> : <Menu />}
            </button>
          </div>
        </header>
      </div>
      {mobileMenu && (
        <div className="mobile-menu">
          {nav.map(([label, id]) => (
            <button key={id} onClick={() => go(id)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {page === "home" && (
        <>
          <section
            className="hero"
            onMouseMove={handleHeroMouseMove}
            onMouseLeave={handleHeroMouseLeave}
          >
            <div
              className="hero-photo-stack"
              style={{
                transform: `translate(${heroParallax.x}px, ${heroParallax.y}px)`,
              }}
            >
              {heroImages.map((img, i) => (
                <img
                  key={img.src}
                  className={`hero-photo${i === heroIndex ? " active" : ""}`}
                  src={img.src}
                  style={{ objectPosition: img.position }}
                  alt="BUSH ungdomsklubb på Holmlia"
                />
              ))}
            </div>
            <div className="hero-overlay" />
            <div className="hero-content hero-content-center">
              <div className="hero-actions">
                <button
                  className="button button-white button-glow"
                  onMouseMove={handleGlowMouseMove}
                  onClick={() => {
                    setAuthMode("signup");
                    setModal("auth");
                  }}
                >
                  <span className="button-label">
                    Bli medlem <ArrowUpRight />
                  </span>
                </button>
                <button
                  className="button button-outline button-glow"
                  onMouseMove={handleGlowMouseMove}
                  onClick={() => {
                    setAuthMode("login");
                    setModal("auth");
                  }}
                >
                  <span className="button-label">Logg inn</span>
                </button>
                <button
                  className="button button-outline button-glow"
                  onMouseMove={handleGlowMouseMove}
                  onClick={() => setModal("app")}
                >
                  <span className="button-label">
                    <Smartphone size={17} /> Last ned appen
                  </span>
                </button>
              </div>
            </div>
          </section>
          <section className="rooms-section">
            <div className="section-head">
              <div>
                <h2>Hva har du lyst til?</h2>
              </div>
              <span className="muted">Seks rom. Masse muligheter.</span>
            </div>
            <div
              className={`room-carousel${roomsInView ? " in-view" : ""}`}
              ref={roomsCarouselRef}
              onPointerDown={roomPointerDown}
              onPointerMove={roomPointerMove}
              onPointerUp={roomPointerEnd}
              onPointerCancel={roomPointerEnd}
              onWheel={roomWheelMove}
            >
              <div className="room-carousel-track" ref={roomTrackRef}>
                {rooms.map((r, i) => {
                  const diff = roomDiff(i);
                  const dist = Math.abs(diff);
                  const opacity = Math.max(0.2, 1 - dist * 0.65);
                  const scale = Math.max(0.78, 1 - Math.min(dist, 1) * 0.14);
                  return (
                    <div
                      className={`room-carousel-slide${dist < 0.5 ? " active" : ""}`}
                      key={r[0]}
                      data-index={i}
                      ref={(el) => {
                        roomCardEls.current[i] = el;
                      }}
                      style={{
                        transform: `translateX(calc(-50% + ${diff * roomStep}px)) scale(${scale})`,
                        opacity,
                        transition:
                          "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s",
                      }}
                    >
                      <button
                        className="room-card"
                        tabIndex={dist < 0.5 ? 0 : -1}
                        onClick={() => roomCardClick(i)}
                      >
                        <span className="room-number">
                          {String(i + 1).padStart(2, "0")} / BUSH
                        </span>
                        <h3>{r[0]}</h3>
                        <p>{r[1]}</p>
                        <span className="room-arrow">
                          <ArrowUpRight />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
          <section className="news-home">
            <div className="section-head">
              <div>
                <span className="eyebrow">02 / SISTE FRA BUSH</span>
                <h2>Nyheter</h2>
              </div>
              <button className="text-link" onClick={() => go("news")}>
                Alle nyheter <ArrowUpRight />
              </button>
            </div>
            <div className="news-grid">
              {posts.slice(0, 3).map((p) => (
                <article className="news-card" key={p.id}>
                  <div className="news-meta">
                    <Newspaper size={16} /> NYHET ·{" "}
                    {new Date(p.created_at).toLocaleDateString("no-NO")}
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </article>
              ))}
            </div>
          </section>
          <section className="join-band">
            <span className="eyebrow">BUSH · HOLMLIA</span>
            <h2>Vi sees på klubben.</h2>
            <button className="button button-dark" onClick={() => go("join")}>
              Bli medlem <ArrowUpRight />
            </button>
          </section>
        </>
      )}
      {page === "activities" && (
        <section className="page-section">
          <div className="eyebrow">AKTIVITETER</div>
          <h1>
            Finn din <em>greie.</em>
          </h1>
          <p className="page-intro">
            Sjekk ut rommene og finn ut hva du vil gjøre.
          </p>
          <div className="rooms-grid">
            {rooms.map((r, i) => (
              <button
                className="room-card"
                key={r[0]}
                onClick={() => {
                  setRoom({ title: r[0], desc: r[1] });
                  go("room");
                }}
              >
                <span className="room-number">
                  {String(i + 1).padStart(2, "0")} / BUSH
                </span>
                <h3>{r[0]}</h3>
                <p>{r[1]}</p>
                <span className="room-arrow">
                  <ArrowUpRight />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {page === "room" && (
        <section className="page-section">
          <div className="eyebrow">BUSH · ROM</div>
          <h1>
            {room?.title || "Rom"}
          </h1>
          <p className="page-intro">{room?.desc}</p>
          <div className="event-list full-events">
            {events.filter((ev) => ev.room === room?.title).length === 0 && (
              <p className="muted">Ingen planlagte aktiviteter her ennå.</p>
            )}
            {events
              .filter((ev) => ev.room === room?.title)
              .map((ev) => (
                <article key={ev.id}>
                  <div className="event-date">
                    <CalendarDays size={17} />
                    <span>{ev.event_date}</span>
                  </div>
                  <div>
                    <h3>{ev.title}</h3>
                    <p>
                      {ev.room} · {ev.event_time}
                      {hasApi && attendanceCounts[ev.id] !== undefined && (
                        <> · {attendanceCounts[ev.id]} påmeldt</>
                      )}
                    </p>
                  </div>
                  <button onClick={() => book(ev)} aria-label="Meld deg på">
                    <ArrowUpRight />
                  </button>
                </article>
              ))}
          </div>
        </section>
      )}
      {page === "news" && (
        <section className="page-section news-page">
          <div className="eyebrow">BUSH · OPPDATERINGER</div>
          <h1>
            Nyheter <em>fra klubben.</em>
          </h1>
          <p className="page-intro">
            Siste nytt, beskjeder og ting vi vil dele.
          </p>
          <div className="news-grid news-grid-all">
            {posts.map((p) => (
              <article className="news-card" key={p.id}>
                <div className="news-meta">
                  <Newspaper size={16} /> NYHET ·{" "}
                  {new Date(p.created_at).toLocaleDateString("no-NO")}
                </div>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      {page === "events" && (
        <section className="page-section">
          <div className="eyebrow">AKTIVITETER OG PÅMELDING</div>
          <h1>
            Hva <em>skjer?</em>
          </h1>
          <div className="event-list full-events">
            {events.map((ev) => (
              <article key={ev.id}>
                <div className="event-date">
                  <CalendarDays size={17} />
                  <span>{ev.event_date}</span>
                </div>
                <div>
                  <h3>{ev.title}</h3>
                  <p>
                    {ev.room} · {ev.event_time}
                    {hasApi && attendanceCounts[ev.id] !== undefined && (
                      <> · {attendanceCounts[ev.id]} påmeldt</>
                    )}
                  </p>
                </div>
                <button onClick={() => book(ev)} aria-label="Meld deg på">
                  <ArrowUpRight />
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
      {page === "join" && (
        <section className="page-section join-page">
          <div className="eyebrow">BLI MED I BUSH</div>
          <h1>
            Kom som <em>du er.</em>
          </h1>
          <p className="page-intro">
            Opprett en demo-profil og utforsk medlemsopplevelsen. Betaling er
            ikke aktiv i denne demoen.
          </p>
          <button
            className="button button-dark"
            onClick={() => {
              setAuthMode("signup");
              setModal("auth");
            }}
          >
            Opprett profil <ArrowUpRight />
          </button>
          <div className="fake-payment">
            <div>
              <h3>Medlemsbetaling · Demo</h3>
              <p>Betalingsløsningen er under arbeid. Ingen betaling tas her.</p>
            </div>
            <button
              className="button button-orange"
              onClick={() => say("Betaling er ikke aktivert i demoen")}
            >
              Betaling kommer
            </button>
          </div>
        </section>
      )}
      {page === "profile" && (
        <section className="page-section profile-page">
          <h1>
            Hei <em>{(user?.name || "der").split(" ")[0]}</em>!
          </h1>
          <p className="page-intro">
            Her finner du profilen og aktivitetene dine.
          </p>
          <div className="profile-panel">
            <div className="profile-heading">
              <div
                className={`avatar${avatarId ? ` avatar-${avatarId}` : ""}`}
              >
                {avatarId
                  ? avatarPresets.find((a) => a.id === avatarId)?.emoji
                  : (user?.name || "M").slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h2>{user?.name || user?.email}</h2>
                <p>
                  {user?.email} · {isAdmin ? "Administrator" : "Medlem"}
                  {user?.phone ? ` · ${user.phone}` : ""}
                  {user?.birthDate ? ` · f. ${user.birthDate}` : ""}
                </p>
              </div>
            </div>
            <div className="avatar-picker">
              <span className="avatar-picker-label">Velg profilbilde</span>
              <div className="avatar-picker-grid">
                {avatarPresets.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className={`avatar-swatch avatar-${a.id}${avatarId === a.id ? " selected" : ""}`}
                    onClick={() => chooseAvatar(a.id)}
                    aria-label={`Velg profilbilde ${a.id}`}
                  >
                    {a.emoji}
                  </button>
                ))}
              </div>
            </div>
            <div className="profile-actions">
              <button
                className="button button-white"
                onClick={() => go("events")}
              >
                Se aktiviteter <ArrowUpRight />
              </button>
              <button className="button button-outline-dark" onClick={signOut}>
                <LogOut /> Logg ut
              </button>
            </div>
          </div>
          <h2 className="profile-subhead">Mine påmeldinger</h2>
          {events
            .filter((e) => bookings.includes(e.id))
            .map((e) => (
              <p className="booking-row" key={e.id}>
                {e.title} · {e.event_date}
              </p>
            ))}
          {!isAdmin && (
            <p className="muted">
              Demo-medlem. Ingen ekte personopplysninger brukes.
            </p>
          )}
          {isAdmin && (
            <div className="admin-panel">
              <div className="admin-header">
                <div>
                  <span className="eyebrow">ADMIN</span>
                  <h2>Kontrollpanel</h2>
                </div>
                <span className="admin-tag">
                  <ShieldCheck size={15} /> Administrator
                </span>
              </div>

              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <span className="admin-stat-label">Medlemmer</span>
                  <span className="admin-stat-value">
                    {hasApi ? adminStats.memberCount : "–"}
                  </span>
                  <span className="admin-stat-sub">totalt registrert</span>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-label">Aktiviteter</span>
                  <span className="admin-stat-value">{events.length}</span>
                  <span className="admin-stat-sub">publisert</span>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-label">Nyheter</span>
                  <span className="admin-stat-value">{posts.length}</span>
                  <span className="admin-stat-sub">publisert</span>
                </div>
                <div className="admin-stat-card admin-stat-card-wide">
                  <span className="admin-stat-label">
                    Mest populære aktivitet
                  </span>
                  {topActivity ? (
                    <>
                      <span className="admin-stat-value admin-stat-value-sm">
                        {topActivity.title}
                      </span>
                      <span className="admin-stat-sub">
                        {topActivity.attendee_count} påmeldte · {topActivity.room}
                      </span>
                    </>
                  ) : (
                    <span className="admin-stat-sub">
                      Ingen påmeldinger ennå
                    </span>
                  )}
                </div>
              </div>

              {hasApi && adminStats.members.length > 0 && (
                <div className="admin-members">
                  <h3>Nylig innmeldte</h3>
                  {adminStats.members.slice(0, 6).map((m) => (
                    <div className="admin-member-row" key={m.id}>
                      <span>{m.full_name || "(uten navn)"}</span>
                      <span className="muted">
                        {new Date(m.created_at).toLocaleDateString("no-NO")}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="admin-actions-row">
                <button
                  className="button button-orange"
                  onClick={() => setShowPostForm((v) => !v)}
                >
                  <Plus size={16} /> {showPostForm ? "Lukk skjema" : "Ny nyhet"}
                </button>
                <button
                  className="button button-outline-dark"
                  onClick={() => setShowEventForm((v) => !v)}
                >
                  <Plus size={16} />{" "}
                  {showEventForm ? "Lukk skjema" : "Ny aktivitet"}
                </button>
              </div>

              {showPostForm && (
                <div className="admin-create">
                  <h3>Publiser nyhet</h3>
                  <form onSubmit={publishPost}>
                    <input
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder="Hovedtittel / overskrift"
                      required
                      maxLength={120}
                    />
                    <textarea
                      value={postBody}
                      onChange={(e) => setPostBody(e.target.value)}
                      placeholder="Nyhetstekst ..."
                      required
                      maxLength={4000}
                    />
                    <button className="button button-orange">
                      <Plus size={16} /> Publiser nyhet
                    </button>
                  </form>
                </div>
              )}

              {showEventForm && (
                <div className="admin-create">
                  <h3>Legg til aktivitet</h3>
                  <form onSubmit={createEvent}>
                    <input
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      placeholder="Aktivitetens navn"
                      required
                      maxLength={100}
                    />
                    <select
                      value={eventRoom}
                      onChange={(e) => setEventRoom(e.target.value)}
                    >
                      {rooms.map((r) => (
                        <option key={r[0]}>{r[0]}</option>
                      ))}
                    </select>
                    <div className="date-time-row">
                      <input
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        required
                      />
                      <input
                        type="time"
                        value={eventTime}
                        onChange={(e) => setEventTime(e.target.value)}
                        required
                      />
                    </div>
                    <button className="button button-orange">
                      <Plus size={16} /> Publiser aktivitet
                    </button>
                  </form>
                </div>
              )}

              <div className="admin-posts">
                <h3>Publiserte nyheter ({posts.length})</h3>
                {posts.map((p) => (
                  <div className="admin-post" key={p.id}>
                    <div>
                      <b>{p.title}</b>
                      <p>{p.body}</p>
                      <small>
                        {p.author_name || p.author || "BUSH"} ·{" "}
                        {new Date(p.created_at).toLocaleDateString("no-NO")}
                      </small>
                    </div>
                    <button
                      onClick={() => removePost(p)}
                      title="Slett nyhet"
                      aria-label="Slett nyhet"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="admin-posts">
                <h3>Aktiviteter ({events.length})</h3>
                {events.map((ev) => (
                  <div className="admin-post admin-post-event" key={ev.id}>
                    <div className="admin-post-row">
                      <div>
                        <b>{ev.title}</b>
                        <p>
                          {ev.event_date} · {ev.event_time} · {ev.room}
                          {hasApi && attendanceCounts[ev.id] !== undefined && (
                            <> · {attendanceCounts[ev.id]} påmeldt</>
                          )}
                        </p>
                      </div>
                      <div className="admin-post-actions">
                        {hasApi && (
                          <button
                            className="text-link"
                            onClick={() => toggleRoster(ev)}
                          >
                            {rosterOpenId === ev.id
                              ? "Lukk liste"
                              : "Se påmeldte"}
                          </button>
                        )}
                        <button
                          onClick={() => deleteEvent(ev)}
                          aria-label="Slett aktivitet"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    {rosterOpenId === ev.id && (
                      <div className="roster-list">
                        {roster.length === 0 && (
                          <p className="muted">Ingen påmeldte ennå.</p>
                        )}
                        {roster.map((r) => (
                          <p key={r.user_id}>
                            {r.full_name || "(ukjent navn)"}
                            {r.phone ? ` · ${r.phone}` : ""}
                            {r.guardian_name
                              ? ` · Foresatt: ${r.guardian_name} (${r.guardian_phone || "ingen telefon"})`
                              : ""}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
      <section className="location-section">
        <div className="location-info">
          <span className="eyebrow">FINN OSS</span>
          <h2>Dyretråkket 30, 1251 Oslo</h2>
          <a
            className="text-link"
            href="https://www.google.com/maps/place/Dyretr%C3%A5kket+30,+1251+Oslo"
            target="_blank"
            rel="noreferrer"
          >
            Åpne i Google Maps <ArrowUpRight />
          </a>
        </div>
        <iframe
          className="location-map"
          title="Kart til BUSH"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src="https://www.google.com/maps?q=Dyretr%C3%A5kket+30,+1251+Oslo&output=embed"
        />
      </section>
      <footer>
        <div className="footer-logo">
          <img src="/bush-logo.png" alt="BUSH" />
        </div>
        <p>Barne- og ungdomssenteret på Holmlia</p>
        <span>DEMO · 2026</span>
      </footer>
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal("")}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setModal("")}
              aria-label="Lukk"
            >
              <X />
            </button>
            {modal === "confirm" && confirmState ? (
              <>
                <span className="eyebrow">BEKREFT</span>
                <h2>Er du sikker?</h2>
                <p className="page-intro confirm-message">
                  {confirmState.message}
                </p>
                <div className="confirm-actions">
                  <button
                    className="button button-outline-dark"
                    onClick={closeConfirm}
                  >
                    Avbryt
                  </button>
                  <button className="button button-orange" onClick={runConfirm}>
                    Ja, fortsett
                  </button>
                </div>
              </>
            ) : modal === "app" ? (
              <>
                <span className="eyebrow">BUSH-APPEN</span>
                <h2>Last ned appen</h2>
                <p className="page-intro app-modal-text">
                  Appen er under utvikling og er ikke klar ennå. Vi jobber med
                  å lage en app slik at du enklere kan følge med på BUSH –
                  den kommer her så snart den er klar!
                </p>
                <button
                  className="button button-orange"
                  onClick={() => setModal("")}
                >
                  Greit, jeg venter <ArrowUpRight />
                </button>
              </>
            ) : modal === "auth" ? (
              <>
                <span className="eyebrow">MEDLEMSKAP</span>
                <h2>{authMode === "login" ? "Logg inn" : "Bli medlem"}</h2>
                <div className="auth-switch">
                  <button
                    className={authMode === "login" ? "active" : ""}
                    onClick={() => setAuthMode("login")}
                  >
                    Logg inn
                  </button>
                  <button
                    className={authMode === "signup" ? "active" : ""}
                    onClick={() => setAuthMode("signup")}
                  >
                    Opprett konto
                  </button>
                </div>
                <form className="auth-form" onSubmit={authSubmit}>
                  {authMode === "signup" && (
                    <>
                      <label>
                        Fullt navn
                        <input
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          required
                        />
                      </label>
                      <label>
                        Fødselsdato
                        <input
                          type="date"
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          required
                        />
                      </label>
                      <label>
                        Telefonnummer
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                        />
                      </label>
                    </>
                  )}
                  <label>
                    E-post
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Passord
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </label>
                  {authMode === "signup" && signupIsMinor && (
                    <div className="guardian-box">
                      <p className="guardian-note">
                        Siden medlemmet er under 18 år må en foresatt bekrefte
                        medlemskapet digitalt her.
                      </p>
                      <label>
                        Foresatt – fullt navn
                        <input
                          value={guardianName}
                          onChange={(e) => setGuardianName(e.target.value)}
                          required
                        />
                      </label>
                      <label>
                        Foresatt – telefonnummer
                        <input
                          type="tel"
                          value={guardianPhone}
                          onChange={(e) => setGuardianPhone(e.target.value)}
                          required
                        />
                      </label>
                      <label className="guardian-consent">
                        <input
                          type="checkbox"
                          checked={guardianConsent}
                          onChange={(e) => setGuardianConsent(e.target.checked)}
                          required
                        />
                        Jeg er foresatt og samtykker digitalt til at{" "}
                        {fullName.trim() || "medlemmet"} blir medlem av BUSH.
                      </label>
                    </div>
                  )}
                  <button className="button button-orange" type="submit">
                    {authMode === "login" ? "Logg inn" : "Opprett konto"}{" "}
                    <ArrowUpRight />
                  </button>
                </form>
                <div className="demo-hint">
                  {hasApi
                    ? "Innlogging går via BUSH sitt eget API. Admin-rollen må settes manuelt i databasen."
                    : "Demo-admin: admin@bush.demo / demo1234. Andre kontoer er lokale demo-brukere."}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
