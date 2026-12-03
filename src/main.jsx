import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { supabase } from "./supabase";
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
} from "lucide-react";
import "./style.css";
const DEMO_ADMIN_EMAIL = "admin@bush.demo";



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
  const [email, setEmail] = useState("admin@bush.demo"),
    [password, setPassword] = useState("demo1234"),
    [postTitle, setPostTitle] = useState(""),
    [postBody, setPostBody] = useState(""),
    [eventTitle, setEventTitle] = useState(""),
    [eventRoom, setEventRoom] = useState(rooms[0][0]),
    [eventDate, setEventDate] = useState("2026-12-10"),
    [eventTime, setEventTime] = useState("18:00");
  const isAdmin = user?.role === "admin";
  const say = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2800);
  };
  useEffect(() => {
    document.body.classList.add("loaded");
  }, []);
  useEffect(() => {
    localStorage.setItem("bush_posts", JSON.stringify(posts));
  }, [posts]);
  useEffect(() => {
    localStorage.setItem("bush_events", JSON.stringify(events));
  }, [events]);
  useEffect(() => {
    localStorage.setItem("bush_bookings", JSON.stringify(bookings));
  }, [bookings]);
  useEffect(() => {
    if (!supabase) return;
    (async () => {
      const { data, error } = await supabase
        .from("news_posts")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });
      if (!error && data) setPosts(data);
      const ev = await supabase
        .from("activities")
        .select("*")
        .order("event_date", { ascending: true });
      if (!ev.error && ev.data) setEvents(ev.data);
    })();
  }, []);

async function authSubmit(e) {
  e.preventDefault();

  if (supabase) {
    try {
      let result;

      if (authMode === "signup")
        result = await supabase.auth.signUp({ email, password });
      else
        result = await supabase.auth.signInWithPassword({ email, password });

      if (result.error) throw result.error;

      if (authMode === "signup") {
        say("Konto opprettet. Bekreft e-posten hvis Supabase ber om det.");
        return;
      }

      const authUser = result.data.user;
      const profile = await supabase
        .from("profiles")
        .select("role,display_name")
        .eq("id", authUser.id)
        .single();

      setUser({
        id: authUser.id,
        email: authUser.email,
        name: profile.data?.display_name || authUser.email.split("@")[0],
        role: profile.data?.role || "member",
      });

      setPage("profile");
      setModal("");
      say("Logget inn");
      return;
    } catch (err) {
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
    setPage("profile");
    setModal("");
    say("Logget inn som demo-admin");
  } else if (authMode === "signup") {
    setUser({ email, name: email.split("@")[0], role: "member" });
    setPage("profile");
    setModal("");
    say("Demo-medlemskonto opprettet");
  } else {
    setUser({ email, name: email.split("@")[0], role: "member" });
    setPage("profile");
    setModal("");
    say("Logget inn som testmedlem");
  }
}

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setPage("home");
    say("Du er logget ut");
  }
  async function publishPost(e) {
    e.preventDefault();
    if (!isAdmin || !postTitle.trim() || !postBody.trim()) return;
    const newPost = {
      id: crypto.randomUUID(),
      title: postTitle.trim(),
      body: postBody.trim(),
      created_at: new Date().toISOString(),
      author: user.name || "Admin",
      published: true,
    };
    if (supabase) {
      const { data, error } = await supabase
        .from("news_posts")
        .insert({
          title: newPost.title,
          body: newPost.body,
          author_name: newPost.author,
          published: true,
        })
        .select()
        .single();
      if (error) {
        say("Kunne ikke lagre innlegget: " + error.message);
        return;
      }
      setPosts([data, ...posts]);
    } else setPosts([newPost, ...posts]);
    setPostTitle("");
    setPostBody("");
    say("Innlegget er publisert og vises under Nyheter");
  }
  async function removePost(post) {
    if (!isAdmin) return;
    if (supabase && !String(post.id).startsWith("seed-")) {
      const { error } = await supabase
        .from("news_posts")
        .delete()
        .eq("id", post.id);
      if (error) {
        say("Sletting feilet: " + error.message);
        return;
      }
    }
    setPosts(posts.filter((p) => p.id !== post.id));
    say("Innlegg slettet");
  }
  async function createEvent(e) {
    e.preventDefault();
    if (!isAdmin || !eventTitle.trim()) return;
    const item = {
      id: crypto.randomUUID(),
      title: eventTitle.trim(),
      room: eventRoom,
      event_date: eventDate,
      event_time: eventTime,
    };
    if (supabase) {
      const { data, error } = await supabase
        .from("activities")
        .insert({
          title: item.title,
          room: item.room,
          event_date: item.event_date,
          event_time: item.event_time,
        })
        .select()
        .single();
      if (error) {
        say("Kunne ikke lagre aktiviteten: " + error.message);
        return;
      }
      setEvents([...events, data]);
    } else setEvents([...events, item]);
    setEventTitle("");
    say("Aktiviteten er publisert");
  }
  async function deleteEvent(ev) {
    if (!isAdmin) return;
    if (supabase && !String(ev.id).startsWith("seed-")) {
      const { error } = await supabase
        .from("activities")
        .delete()
        .eq("id", ev.id);
      if (error) {
        say("Sletting feilet: " + error.message);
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
      say("Du er allerede påmeldt denne demo-aktiviteten");
      return;
    }
    if (supabase && user.id) {
      const { error } = await supabase
        .from("activity_bookings")
        .insert({ activity_id: ev.id, user_id: user.id });
      if (error) {
        say("Booking feilet: " + error.message);
        return;
      }
    }
    setBookings([...bookings, ev.id]);
    say("Du er påmeldt: " + ev.title);
  }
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
            <span>{user ? "Min side" : "Logg inn"}</span>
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
          <section className="hero">
            <img
              className="hero-photo"
              src="/bush-building.png"
              alt="BUSH ungdomsklubb på Holmlia"
            />
            <div className="hero-overlay" />
            <div className="hero-content">
              <p className="eyebrow">BARNE- OG UNGDOMSSENTER PÅ HOLMLIA</p>
              <h1>
                Et sted å være.
                <br />
                <em>Et sted å bli.</em>
              </h1>
              <p className="hero-lead">
                Finn folk, aktiviteter og nye ting å prøve. BUSH er ditt sted
                etter skoletid.
              </p>
              <div className="hero-actions">
                <button
                  className="button button-white"
                  onClick={() => {
                    setAuthMode("signup");
                    setModal("auth");
                  }}
                >
                  Bli medlem <ArrowUpRight />
                </button>
                <button
                  className="button button-outline"
                  onClick={() => {
                    setAuthMode("login");
                    setModal("auth");
                  }}
                >
                  Logg inn
                </button>
              </div>
            </div>
            <div className="hero-bottom">
              <span>HOLMLIA · OSLO</span>
              <span>Et fellesskap for ungdom</span>
            </div>
          </section>
          <section className="intro-section">
            <div className="intro-label">01 / OM BUSH</div>
            <div className="intro-main">
              <h2>
                Mer enn bare
                <br />
                <span>et sted å henge.</span>
              </h2>
              <p>
                Vi er et ungdomssted med rom for gaming, musikk, film, aktivitet
                og folk. Kom som du er, finn noe du liker, eller prøv noe helt
                nytt.
              </p>
            </div>
          </section>
          <section className="rooms-section">
            <div className="section-head">
              <div>
                <span className="eyebrow">02 / FINN DIN GREIE</span>
                <h2>Hva har du lyst til?</h2>
              </div>
              <span className="muted">Seks rom. Masse muligheter.</span>
            </div>
            <div className="rooms-grid">
              {rooms.map((r, i) => (
                <button
                  className="room-card"
                  key={r[0]}
                  onClick={() => {
                    setRoom({ title: r[0], desc: r[1] });
                    setModal("room");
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
          <section className="news-home">
            <div className="section-head">
              <div>
                <span className="eyebrow">03 / SISTE FRA BUSH</span>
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
          <section className="event-preview">
            <div>
              <span className="eyebrow">04 / PÅ PROGRAMMET</span>
              <h2>
                Det skjer
                <br />
                <em>hos oss.</em>
              </h2>
            </div>
            <div className="event-list">
              {events.slice(0, 3).map((ev) => (
                <article key={ev.id}>
                  <div className="event-date">
                    <CalendarDays size={17} />
                    <span>{ev.event_date}</span>
                  </div>
                  <div>
                    <h3>{ev.title}</h3>
                    <p>
                      {ev.room} · {ev.event_time}
                    </p>
                  </div>
                  <button
                    onClick={() => go("events")}
                    aria-label="Se aktivitet"
                  >
                    <ArrowUpRight />
                  </button>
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
                  setModal("room");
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
          <div className="eyebrow">MIN SIDE</div>
          <h1>
            Hei, <em>{user?.name || "medlem"}.</em>
          </h1>
          <p className="page-intro">
            Her finner du profilen og aktivitetene dine.
          </p>
          <div className="profile-panel">
            <div className="profile-heading">
              <div className="avatar">
                {(user?.name || "M").slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h2>{user?.name || user?.email}</h2>
                <p>
                  {user?.email} · {isAdmin ? "Administrator" : "Medlem"}
                </p>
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
                      onChange={(e) => setEventTime(e)}
                      required
                    />
                  </div>
                  <button className="button button-orange">
                    <Plus size={16} /> Publiser aktivitet
                  </button>
                </form>
              </div>
              <div className="admin-posts">
                <h3>Aktiviteter ({events.length})</h3>
                {events.map((ev) => (
                  <div className="admin-post" key={ev.id}>
                    <div>
                      <b>{ev.title}</b>
                      <p>
                        {ev.event_date} · {ev.event_time} · {ev.room}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteEvent(ev)}
                      aria-label="Slett aktivitet"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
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
            {modal === "auth" ? (
              <>
                <span className="eyebrow">DEMO-PROFIL</span>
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
                  <button className="button button-orange" type="submit">
                    {authMode === "login" ? "Logg inn" : "Opprett demo-konto"}{" "}
                    <ArrowUpRight />
                  </button>
                </form>
                <div className="demo-hint">
                  {supabase
                    ? "Supabase-innlogging er aktiv. Admin-rollen må settes i databasen."
                    : "Demo-admin: admin@bush.demo / demo1234. Andre kontoer er lokale demo-brukere."}
                </div>
              </>
            ) : (
              <>
                <span className="eyebrow">BUSH · ROM</span>
                <h2>{room?.title}</h2>
                <p>{room?.desc}</p>
                <button
                  className="button button-orange"
                  onClick={() => {
                    go("events");
                    setModal("");
                  }}
                >
                  Se aktiviteter <ArrowUpRight />
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
