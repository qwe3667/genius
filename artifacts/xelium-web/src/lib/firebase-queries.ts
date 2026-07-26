import { db } from './firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, setDoc, getDoc, orderBy } from 'firebase/firestore';
import type { TheoryRating, StoryRating, IntelligenceReport } from '@workspace/api-client-react';

export interface FirebaseTheory {
  id?: string;
  userId: string;
  theory: string;
  subject?: string;
  messages: any[];
  conclusion: string;
  rating: TheoryRating;
  createdAt: string;
}

export interface FirebaseStory {
  id?: string;
  userId: string;
  title: string;
  content: string;
  completed: boolean;
  rating?: StoryRating;
  createdAt: string;
  updatedAt: string;
}

export interface FirebaseProfile {
  displayName: string;
  streak: number;
  totalDays: number;
  lastActiveDate: string;
}

// Theories
export const saveTheory = async (theoryData: FirebaseTheory): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, 'theories'), theoryData);
    return docRef.id;
  } catch (err: any) {
    if (err?.code === 'permission-denied') {
      throw new Error('FIREBASE_RULES_ERROR');
    }
    throw err;
  }
};

export const getTheoriesByUser = async (userId: string): Promise<FirebaseTheory[]> => {
  try {
    const q = query(collection(db, 'theories'), where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirebaseTheory));
  } catch (err: any) {
    if (err?.code === 'permission-denied') return [];
    throw err;
  }
};

// Stories
export const saveStory = async (storyData: FirebaseStory): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, 'stories'), storyData);
    return docRef.id;
  } catch (err: any) {
    if (err?.code === 'permission-denied') {
      throw new Error('FIREBASE_RULES_ERROR');
    }
    throw err;
  }
};

export const updateStory = async (storyId: string, updates: Partial<FirebaseStory>): Promise<void> => {
  try {
    const storyRef = doc(db, 'stories', storyId);
    await updateDoc(storyRef, updates);
  } catch (err: any) {
    if (err?.code === 'permission-denied') throw new Error('FIREBASE_RULES_ERROR');
    throw err;
  }
};

export const getStoriesByUser = async (userId: string): Promise<FirebaseStory[]> => {
  try {
    const q = query(collection(db, 'stories'), where('userId', '==', userId), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirebaseStory));
  } catch (err: any) {
    if (err?.code === 'permission-denied') return [];
    throw err;
  }
};

// Reports
export const saveReport = async (userId: string, reportData: IntelligenceReport): Promise<void> => {
  try {
    await setDoc(doc(db, 'reports', userId), reportData);
  } catch (err: any) {
    if (err?.code === 'permission-denied') throw new Error('FIREBASE_RULES_ERROR');
    throw err;
  }
};

export const getReport = async (userId: string): Promise<IntelligenceReport | null> => {
  try {
    const docRef = doc(db, 'reports', userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as IntelligenceReport;
    }
    return null;
  } catch (err: any) {
    if (err?.code === 'permission-denied') return null;
    throw err;
  }
};

// Profiles & Streaks
export const updateProfileActivity = async (userId: string, displayName: string): Promise<void> => {
  try {
    const profileRef = doc(db, 'profiles', userId);
    const docSnap = await getDoc(profileRef);
    const today = new Date().toISOString().split('T')[0];

    if (docSnap.exists()) {
      const data = docSnap.data() as FirebaseProfile;
      if (data.lastActiveDate !== today) {
        const lastDate = new Date(data.lastActiveDate);
        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        const isConsecutive = lastDate.toISOString().split('T')[0] === yesterdayDate.toISOString().split('T')[0];
        await updateDoc(profileRef, {
          streak: isConsecutive ? data.streak + 1 : 1,
          totalDays: data.totalDays + 1,
          lastActiveDate: today,
        });
      }
    } else {
      await setDoc(profileRef, {
        displayName,
        streak: 1,
        totalDays: 1,
        lastActiveDate: today,
      });
    }
  } catch (err: any) {
    // Silently ignore permission errors on profile update — non-critical
    if (err?.code === 'permission-denied') return;
    throw err;
  }
};

export const getProfile = async (userId: string): Promise<FirebaseProfile | null> => {
  try {
    const docRef = doc(db, 'profiles', userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as FirebaseProfile;
    }
    return null;
  } catch (err: any) {
    if (err?.code === 'permission-denied') return null;
    throw err;
  }
};
