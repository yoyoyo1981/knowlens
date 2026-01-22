import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore'
import { db } from './firebase'

// Types
export interface UserProfile {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  createdAt: Timestamp
  updatedAt: Timestamp
}

export interface Favorite {
  id: string
  knowledgeId: number
  title: string
  excerpt: string
  createdAt: Timestamp
}

export interface Bookmark {
  id: string
  knowledgeId: number
  title: string
  excerpt: string
  note?: string
  createdAt: Timestamp
}

export interface ViewHistory {
  id: string
  knowledgeId: number
  title: string
  viewedAt: Timestamp
}

// User Profile
export const createUserProfile = async (uid: string, data: Partial<UserProfile>) => {
  const userRef = doc(db, 'users', uid)
  await setDoc(userRef, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const userRef = doc(db, 'users', uid)
  const userSnap = await getDoc(userRef)
  if (userSnap.exists()) {
    return userSnap.data() as UserProfile
  }
  return null
}

export const updateUserProfile = async (uid: string, data: Partial<UserProfile>) => {
  const userRef = doc(db, 'users', uid)
  await setDoc(userRef, {
    ...data,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

// Favorites
export const addFavorite = async (uid: string, knowledge: { id: number; title: string; excerpt: string }) => {
  const favoriteRef = doc(db, 'users', uid, 'favorites', String(knowledge.id))
  await setDoc(favoriteRef, {
    knowledgeId: knowledge.id,
    title: knowledge.title,
    excerpt: knowledge.excerpt,
    createdAt: serverTimestamp(),
  })
}

export const removeFavorite = async (uid: string, knowledgeId: number) => {
  const favoriteRef = doc(db, 'users', uid, 'favorites', String(knowledgeId))
  await deleteDoc(favoriteRef)
}

export const getFavorites = async (uid: string): Promise<Favorite[]> => {
  const favoritesRef = collection(db, 'users', uid, 'favorites')
  const q = query(favoritesRef, orderBy('createdAt', 'desc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Favorite))
}

export const isFavorite = async (uid: string, knowledgeId: number): Promise<boolean> => {
  const favoriteRef = doc(db, 'users', uid, 'favorites', String(knowledgeId))
  const favoriteSnap = await getDoc(favoriteRef)
  return favoriteSnap.exists()
}

// Bookmarks
export const addBookmark = async (uid: string, knowledge: { id: number; title: string; excerpt: string }, note?: string) => {
  const bookmarkRef = doc(db, 'users', uid, 'bookmarks', String(knowledge.id))
  await setDoc(bookmarkRef, {
    knowledgeId: knowledge.id,
    title: knowledge.title,
    excerpt: knowledge.excerpt,
    note: note || '',
    createdAt: serverTimestamp(),
  })
}

export const removeBookmark = async (uid: string, knowledgeId: number) => {
  const bookmarkRef = doc(db, 'users', uid, 'bookmarks', String(knowledgeId))
  await deleteDoc(bookmarkRef)
}

export const getBookmarks = async (uid: string): Promise<Bookmark[]> => {
  const bookmarksRef = collection(db, 'users', uid, 'bookmarks')
  const q = query(bookmarksRef, orderBy('createdAt', 'desc'))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Bookmark))
}

export const isBookmarked = async (uid: string, knowledgeId: number): Promise<boolean> => {
  const bookmarkRef = doc(db, 'users', uid, 'bookmarks', String(knowledgeId))
  const bookmarkSnap = await getDoc(bookmarkRef)
  return bookmarkSnap.exists()
}

// View History
export const addViewHistory = async (uid: string, knowledge: { id: number; title: string }) => {
  const historyRef = doc(db, 'users', uid, 'viewHistory', String(knowledge.id))
  await setDoc(historyRef, {
    knowledgeId: knowledge.id,
    title: knowledge.title,
    viewedAt: serverTimestamp(),
  })
}

export const getViewHistory = async (uid: string, limitCount: number = 20): Promise<ViewHistory[]> => {
  const historyRef = collection(db, 'users', uid, 'viewHistory')
  const q = query(historyRef, orderBy('viewedAt', 'desc'), limit(limitCount))
  const snapshot = await getDocs(q)
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ViewHistory))
}

export const clearViewHistory = async (uid: string) => {
  const historyRef = collection(db, 'users', uid, 'viewHistory')
  const snapshot = await getDocs(historyRef)
  const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref))
  await Promise.all(deletePromises)
}
