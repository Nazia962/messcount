import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js';
import { getFirestore, collection, doc, query, where, onSnapshot, setDoc, deleteDoc }
  from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';

// Firebase web config is public. Firestore security rules protect the data.
const app = initializeApp({
  apiKey: 'AIzaSyAFuYV6LAKvZrWCj-vfn1BPLol1WwJAhg8',
  authDomain: 'project-564a696b-a381-4975-9fd.firebaseapp.com',
  projectId: 'project-564a696b-a381-4975-9fd',
  appId: '1:30494546418:web:4ad9010b2393d338ee336b'
});
const db = getFirestore(app);
const skips = collection(db, 'skips');
let uid;

export async function connect() {
  uid = (await signInAnonymously(getAuth(app))).user.uid;
}

function parts(day) {
  const [y, m, d] = day.split('-').map(Number);
  return { y, m, d };
}

const dayOf = s => `${s.y}-${String(s.m).padStart(2, '0')}-${String(s.d).padStart(2, '0')}`;

// Live set of this user's skipped meals, as "YYYY-MM-DD_meal".
export function watchMine(onChange, onError) {
  return onSnapshot(query(skips, where('uid', '==', uid)),
    snap => onChange(new Set(snap.docs.map(x => `${dayOf(x.data())}_${x.data().meal}`))),
    onError);
}

// Live number of skips per meal for one day.
export function watchDay(day, onChange, onError) {
  const { y, m, d } = parts(day);
  return onSnapshot(query(skips, where('y', '==', y), where('m', '==', m), where('d', '==', d)),
    snap => {
      const counts = { breakfast: 0, lunch: 0, dinner: 0 };
      snap.docs.forEach(x => counts[x.data().meal]++);
      onChange(counts);
    },
    onError);
}

export function setSkip(day, meal, skip) {
  const { y, m, d } = parts(day);
  const ref = doc(db, 'skips', `${uid}_${y}_${m}_${d}_${meal}`);
  return skip ? setDoc(ref, { uid, y, m, d, meal }) : deleteDoc(ref);
}
