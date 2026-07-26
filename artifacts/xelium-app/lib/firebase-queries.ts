import { db } from './firebase';
import {
  collection, query, where, getDocs, addDoc, updateDoc,
  doc, setDoc, getDoc, orderBy,
} from 'firebase/firestore';

export interface FirebaseTheory {
  id?: string;
  userId: string;
  theory: string;
  subject?: string;
  messages: any[];
  conclusion: string;
  rating: any;
  createdAt: string;
}

export interface FirebaseStory {
  id?: string;
  userId: string;
  title: string;
  content: string;
  completed: boolean;
  rating?: any;
  createdAt: string;
  updatedAt: string;
}

export interface FirebaseProfile {
  displayName: string;
  streak: number;
  totalDays: number;
  lastActiveDate: string;
}

export const saveTheory = async (data: FirebaseTheory): Promise<string> => {
  try {
    const ref = await addDoc(collection(db, 'theories'), data);
    return ref.id;
  } catch (e: any) {
    if (e?.code === 'permission-denied') throw new Error('FIREBASE_RULES_ERROR');
    throw e;
  }
};

export const getTheoriesByUser = async (userId: string): Promise<FirebaseTheory[]> => {
  try {
    const q = query(collection(db, 'theories'), where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirebaseTheory));
  } catch (e: any) {
    if (e?.code === 'permission-denied') return [];
    throw e;
  }
};

export const saveStory = async (data: FirebaseStory): Promise<string> => {
  try {
    const ref = await addDoc(collection(db, 'stories'), data);
    return ref.id;
  } catch (e: any) {
    if (e?.code === 'permission-denied') throw new Error('FIREBASE_RULES_ERROR');
    throw e;
  }
};

export const updateStory = async (storyId: string, updates: Partial<FirebaseStory>): Promise<void> => {
  try {
    await updateDoc(doc(db, 'stories', storyId), updates);
  } catch (e: any) {
    if (e?.code === 'permission-denied') throw new Error('FIREBASE_RULES_ERROR');
    throw e;
  }
};

export const getStoriesByUser = async (userId: string): Promise<FirebaseStory[]> => {
  try {
    const q = query(collection(db, 'stories'), where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirebaseStory));
  } catch (e: any) {
    if (e?.code === 'permission-denied') return [];
    throw e;
  }
};

export const saveReport = async (userId: string, data: any): Promise<void> => {
  try {
    await setDoc(doc(db, 'reports', userId), data);
  } catch (e: any) {
    if (e?.code === 'permission-denied') throw new Error('FIREBASE_RULES_ERROR');
    throw e;
  }
};

export const getReport = async (userId: string): Promise<any | null> => {
  try {
    const snap = await getDoc(doc(db, 'reports', userId));
    return snap.exists() ? snap.data() : null;
  } catch (e: any) {
    if (e?.code === 'permission-denied') return null;
    throw e;
  }
};

export const updateProfileActivity = async (userId: string, displayName: string): Promise<void> => {
  try {
    const ref = doc(db, 'profiles', userId);
    const snap = await getDoc(ref);
    const today = new Date().toISOString().split('T')[0];
    if (snap.exists()) {
      const data = snap.data() as FirebaseProfile;
      if (data.lastActiveDate !== today) {
        const last = new Date(data.lastActiveDate);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const consecutive = last.toISOString().split('T')[0] === yesterday.toISOString().split('T')[0];
        await updateDoc(ref, {
          streak: consecutive ? data.streak + 1 : 1,
          totalDays: data.totalDays + 1,
          lastActiveDate: today,
        });
      }
    } else {
      await setDoc(ref, { displayName, streak: 1, totalDays: 1, lastActiveDate: today });
    }
  } catch (e: any) {
    if (e?.code === 'permission-denied') return;
    throw e;
  }
};

export const getProfile = async (userId: string): Promise<FirebaseProfile | null> => {
  try {
    const snap = await getDoc(doc(db, 'profiles', userId));
    return snap.exists() ? (snap.data() as FirebaseProfile) : null;
  } catch (e: any) {
    if (e?.code === 'permission-denied') return null;
    throw e;
  }
};
