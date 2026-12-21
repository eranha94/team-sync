// All access to Firebase. The security rules decide what each person may do.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, signInAnonymously, signInWithCredential, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, runTransaction, serverTimestamp, Timestamp, writeBatch } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js";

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
const isPhone = (phone) => /^05\d{8}$/.test(phone);

const NC = {
  // null means the visitor has to sign in
  async load() {
    const me = await user();
    if (!me) return null;
    try {
      const board = await getDoc(at("board", "current"));
      return { admin: !me.isAnonymous, rev: board.data()?.rev ?? "", data: JSON.parse(board.data()?.json ?? "{}") };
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
};

window.ncReady(NC);
