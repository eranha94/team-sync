// All access to Firebase. The security rules decide what each person may do.
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, EmailAuthProvider, getAuth, GoogleAuthProvider, linkWithCredential, onAuthStateChanged, signInAnonymously, signInWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut, updatePassword } from "firebase/auth";
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, runTransaction, serverTimestamp, setDoc, Timestamp, writeBatch } from "firebase/firestore/lite";

const local = location.hostname === "localhost";
const app = initializeApp(window.NC_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);
if (local) {
  connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "localhost", 8080);
}

const env = local || /-test\.web\.app$|-test\.firebaseapp\.com$/.test(location.hostname) ? "test" : "live";
const at = (...path) => doc(db, "env", env, ...path);
const all = async (name) => (await getDocs(collection(db, "env", env, name))).docs.map((d) => ({ id: d.id, ...d.data() }));
const denied = (error) => error?.code === "permission-denied";
const say = (message) => Object.assign(new Error(message), { shown: true });
const user = () => new Promise((done) => { const stop = onAuthStateChanged(auth, (u) => { stop(); done(u); }); });

// No look-alike characters, so a code can also be typed by hand
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newCode() {
  let code = "";
  while (code.length < 8) {
    for (const n of crypto.getRandomValues(new Uint8Array(16))) {
      if (n < 248 && code.length < 8) code += LETTERS[n % 31];
    }
  }
  return code;
}

export function normalizePhone(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.startsWith("9725") && digits.length === 12 ? "0" + digits.slice(3) : digits;
}
// Accounts use a random address, so the phone number is not part of it
const address = (key) => `${key}@player.nightmare-camp.com`;
const newKey = () => [...crypto.getRandomValues(new Uint8Array(20))].map((n) => (n % 36).toString(36)).join("");
const byGoogle = (me) => me.providerData.some((p) => p.providerId === "google.com");

const isPhone = (phone) => /^05\d{8}$/.test(phone);

const NC = {
  // null means the visitor has to sign in
  async load() {
    const me = await user();
    if (!me) return null;
    try {
      const board = await getDoc(at("board", "current"));
      return { admin: byGoogle(me), needsPassword: me.isAnonymous, rev: board.data()?.rev ?? "", data: JSON.parse(board.data()?.json ?? "{}") };
    } catch (error) {
      if (denied(error)) return null;
      throw error;
    }
  },

  async save(rev, data) {
    const next = String(Date.now());
    const json = JSON.stringify(data);
    await runTransaction(db, async (t) => {
      const now = await t.get(at("board", "current"));
      if ((now.data()?.rev ?? "") !== rev) throw say("הלוח עודכן ממקום אחר. סגור ופתח מחדש לפני השמירה");
      t.set(at("board", "current"), { json, rev: next, at: serverTimestamp() });
      // The previous version stays as a backup
      if (now.exists()) t.set(at("board", "backup-" + (new Date().getDate() % 10)), now.data());
    });
    return { rev: next, data };
  },

  async people() {
    const [people, members] = await Promise.all([all("people"), all("members")]);
    return people.filter((p) => p.active).map((p) => {
      const last = members.filter((m) => m.phone === p.id && m.epoch === p.epoch).map((m) => m.at?.toMillis() ?? 0);
      const lastLogin = last.length ? Math.max(...last) : null;
      const used = members.some((m) => m.code === p.code);
      return { phone: p.id, name: p.name, lastLogin, waiting: !used && p.expires.toMillis() > Date.now() };
    });
  },

  async invite(rawPhone, rawName) {
    const phone = normalizePhone(rawPhone);
    if (!isPhone(phone)) throw say("יש להזין מספר טלפון ישראלי תקין");
    const old = (await getDoc(at("people", phone))).data();
    const name = String(rawName ?? old?.name ?? "").trim().slice(0, 40);
    if (!name) throw say("יש להזין שם");

    const code = newCode();
    const epoch = old?.epoch ?? 1;
    const expires = Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000);
    const batch = writeBatch(db);
    if (old?.code) batch.delete(at("invites", old.code));
    batch.set(at("people", phone), { name, active: true, epoch, code, expires });
    batch.set(at("invites", code), { phone, epoch, expires, usedBy: null });
    await batch.commit();
    return { phone, name, code };
  },

  async remove(phone) {
    const old = (await getDoc(at("people", phone))).data();
    if (!old) return;
    const batch = writeBatch(db);
    batch.delete(at("invites", old.code));
    batch.set(at("people", phone), { ...old, active: false, epoch: old.epoch + 1 });
    await batch.commit();
  },

  async enter(rawPhone, rawCode) {
    const phone = normalizePhone(rawPhone);
    const code = String(rawCode ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!isPhone(phone)) throw say("יש להזין מספר טלפון ישראלי תקין");
    if (code.length !== 8) throw say("הקוד כולל 8 אותיות וספרות");

    let me = await user();
    if (!me?.isAnonymous) me = (await signInAnonymously(auth)).user;
    try {
      const invite = (await getDoc(at("invites", code))).data();
      const batch = writeBatch(db);
      batch.update(at("invites", code), { usedBy: me.uid });
      batch.set(at("members", me.uid), { phone, code, epoch: invite.epoch, at: serverTimestamp() });
      await batch.commit();
    } catch (error) {
      if (denied(error) || error?.code === "not-found") throw say("הטלפון או הקוד שגויים, או שהקוד כבר נוצל. בקש קוד חדש מהמנהל");
      throw error;
    }
  },

  // After the one-time code. Keeps the same account and adds a password to it
  async setPassword(password) {
    if (password.length < 6) throw say("הסיסמה צריכה לכלול לפחות 6 תווים");
    const me = await user();
    if (!me) throw say("צריך להיכנס קודם עם הקוד");
    const phone = (await getDoc(at("members", me.uid))).data()?.phone;
    if (!phone) throw say("צריך להיכנס קודם עם הקוד");
    // The key is saved first, so a refused write never leaves an account that cannot sign in again
    const key = me.isAnonymous ? newKey() : me.email.split("@")[0];
    await setDoc(at("logins", phone), { key });
    try {
      if (me.isAnonymous) await linkWithCredential(me, EmailAuthProvider.credential(address(key), password));
      else await updatePassword(me, password);
    } catch (error) {
      if (error.code === "auth/operation-not-allowed") throw say("הכניסה עם סיסמה לא מופעלת באתר. פנה למנהל");
      if (/password/.test(error.code)) throw say("הסיסמה חלשה מדי. בחר סיסמה אחרת");
      if (error.code !== "auth/requires-recent-login") throw error;
      // An earlier attempt already saved this password
      try { await signInWithEmailAndPassword(auth, me.email, password); } catch { throw say("עבר יותר מדי זמן. בקש קוד חדש מהמנהל"); }
    }
  },

  async password(rawPhone, password) {
    const phone = normalizePhone(rawPhone);
    if (!isPhone(phone)) throw say("יש להזין מספר טלפון ישראלי תקין");
    const wrong = say("הטלפון או הסיסמה שגויים");
    const login = (await getDoc(at("logins", phone))).data();
    if (!login) throw wrong;
    try {
      await signInWithEmailAndPassword(auth, address(login.key), password);
    } catch (error) {
      if (error.code === "auth/too-many-requests") throw say("יותר מדי ניסיונות. חכה כמה דקות ונסה שוב");
      if (/credential|password|user/.test(error.code)) throw wrong;
      throw error;
    }
    if (await NC.load()) return;
    await signOut(auth);
    throw say("הגישה שלך הוסרה. פנה למנהל");
  },

  async google() {
    if (local && window.NC_TEST_EMAIL) {
      await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: window.NC_TEST_EMAIL, email: window.NC_TEST_EMAIL, email_verified: true })));
    } else {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    }
    if (await NC.load()) return;
    const email = auth.currentUser?.email;
    await signOut(auth);
    throw say(`החשבון ${email} לא מוגדר כמנהל`);
  },

  logout: () => signOut(auth),

  // Design studio, manager only
  studio: {
    designs: async () => (await all("studio_designs")).sort((a, b) => (b.at?.toMillis() ?? 0) - (a.at?.toMillis() ?? 0)),
    async saveDesign(id, design) {
      const json = JSON.stringify(design.layers);
      if (json.length > 480000) throw say("העיצוב גדול מדי לשמירה. מחק כמה שכבות ונסה שוב");
      await setDoc(at("studio_designs", id), { name: String(design.name).slice(0, 60), size: design.size, json, thumb: design.thumb ?? "", at: serverTimestamp() });
    },
    deleteDesign: (id) => deleteDoc(at("studio_designs", id)),
    async putImage(id, data, w, h) {
      if (data.length > 1000000) throw say("התמונה גדולה מדי");
      await setDoc(at("studio_images", id), { data, w, h, at: serverTimestamp() });
    },
    image: async (id) => (await getDoc(at("studio_images", id))).data() ?? null,
    // Players and logos saved once and reused; the thumbnail is small so the list loads fast
    assets: async () => (await all("studio_assets")).sort((a, b) => (b.at?.toMillis() ?? 0) - (a.at?.toMillis() ?? 0)),
    saveAsset: (id, a) => setDoc(at("studio_assets", id), { kind: a.kind, name: String(a.name).slice(0, 40), img: a.img, thumb: a.thumb, at: serverTimestamp() }),
    deleteAsset: (id) => deleteDoc(at("studio_assets", id)),
  },
};

window.ncReady(NC);
