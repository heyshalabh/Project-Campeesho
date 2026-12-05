/**
 * CAMPEESHO Authentication Module
 * Handles Student, Campus Admin, and Super Admin auth flows
 */

import { auth, db } from '../firebase-config.js';
import { showToast, validateEmail, validatePhone, getInitials, setButtonLoading } from './utils.js';

let currentUser = null;
let currentUserData = null;

export function getCurrentUser() {
  return currentUser;
}

export function getCurrentUserData() {
  return currentUserData;
}

/**
 * Listen for auth state changes
 */
export function initAuth(onAuthChange) {
  auth.onAuthStateChanged(async (user) => {
    currentUser = user;
    
    if (user) {
      try {
        const doc = await db.collection('users').doc(user.uid).get();
        if (doc.exists) {
          currentUserData = { id: doc.id, ...doc.data() };
        } else {
          currentUserData = null;
        }
      } catch (err) {
        console.error('Error fetching user data:', err);
        currentUserData = null;
      }
    } else {
      currentUserData = null;
    }
    
    updateNavUI();
    if (onAuthChange) onAuthChange(user, currentUserData);
  });
}

function updateNavUI() {
  const loginBtn = document.getElementById('loginBtn');
  const profileBtn = document.getElementById('profileBtn');
  const profileAvatar = document.getElementById('profileAvatar');
  const profileName = document.getElementById('profileName');
  const campusName = document.getElementById('campusName');

  if (currentUser && currentUserData) {
    if (loginBtn) loginBtn.classList.add('hidden');
    if (profileBtn) {
      profileBtn.classList.remove('hidden');
      if (profileAvatar) {
        if (currentUserData.photoURL) {
          profileAvatar.innerHTML = `<img src="${currentUserData.photoURL}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
        } else {
          profileAvatar.textContent = getInitials(currentUserData.fullName);
        }
      }
      if (profileName) profileName.textContent = currentUserData.fullName?.split(' ')[0] || 'User';
    }
    if (campusName && currentUserData.universityName) {
      campusName.textContent = currentUserData.universityName;
    }
  } else {
    if (loginBtn) loginBtn.classList.remove('hidden');
    if (profileBtn) profileBtn.classList.add('hidden');
  }
}

/**
 * Student Registration
 */
export async function registerStudent(formData) {
  const { fullName, email, password, mobile, rollNumber, campusCode, campusAddress, bio, photoURL } = formData;

  // Validate campus code
  const uniQuery = await db.collection('universities')
    .where('campusCode', '==', campusCode.toUpperCase().trim())
    .where('status', '==', 'active')
    .limit(1)
    .get();

  if (uniQuery.empty) {
    throw new Error('Invalid or inactive campus code. Please check with your Campus Admin.');
  }

  const university = { id: uniQuery.docs[0].id, ...uniQuery.docs[0].data() };

  // Create auth account
  const cred = await auth.createUserWithEmailAndPassword(email, password);
  const user = cred.user;

  // Create user document
  const userData = {
    uid: user.uid,
    fullName: fullName.trim(),
    email: email.toLowerCase().trim(),
    mobile: mobile.trim(),
    rollNumber: rollNumber.trim(),
    universityId: university.id,
    universityName: university.name,
    campusCode: university.campusCode,
    campusAddress: campusAddress.trim() || university.address,
    role: 'student',
    status: 'active',
    bio: bio || '',
    photoURL: photoURL || '',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  await db.collection('users').doc(user.uid).set(userData);

  // Update auth profile
  await user.updateProfile({ displayName: fullName });

  return { user, userData };
}

/**
 * Campus Admin Registration Request
 */
export async function registerCampusAdmin(formData) {
  const { fullName, email, password, mobile, universityName, campusAddress, verificationDetails } = formData;

  // Create auth account
  const cred = await auth.createUserWithEmailAndPassword(email, password);
  const user = cred.user;

  // Create pending user document
  const userData = {
    uid: user.uid,
    fullName: fullName.trim(),
    email: email.toLowerCase().trim(),
    mobile: mobile.trim(),
    role: 'campus_admin_pending',
    status: 'pending',
    universityName: universityName.trim(),
    campusAddress: campusAddress.trim(),
    verificationDetails: verificationDetails || '',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  await db.collection('users').doc(user.uid).set(userData);

  // Create admin request for Super Admin
  await db.collection('campusAdminRequests').add({
    userId: user.uid,
    fullName: userData.fullName,
    email: userData.email,
    mobile: userData.mobile,
    universityName: userData.universityName,
    campusAddress: userData.campusAddress,
    verificationDetails: userData.verificationDetails,
    status: 'pending',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  return { user, userData };
}

/**
 * Login
 */
export async function login(email, password) {
  const cred = await auth.signInWithEmailAndPassword(email, password);
  const doc = await db.collection('users').doc(cred.user.uid).get();
  
  if (!doc.exists) {
    await auth.signOut();
    throw new Error('User profile not found. Please contact support.');
  }

  const data = doc.data();
  
  if (data.status === 'suspended') {
    await auth.signOut();
    throw new Error('Your account has been suspended. Contact support.');
  }

  if (data.role === 'campus_admin_pending') {
    // Allow login but they only see pending status
  }

  return { user: cred.user, userData: { id: doc.id, ...data } };
}

/**
 * Logout
 */
export async function logout() {
  await auth.signOut();
  currentUser = null;
  currentUserData = null;
  window.location.href = '/index.html';
}

/**
 * Forgot Password
 */
export async function resetPassword(email) {
  await auth.sendPasswordResetEmail(email);
}

/**
 * Check if user is Super Admin
 */
export function isSuperAdmin(userData) {
  return userData && userData.role === 'super_admin';
}

/**
 * Check if user is approved Campus Admin
 */
export function isCampusAdmin(userData) {
  return userData && userData.role === 'campus_admin' && userData.status === 'active';
}

/**
 * Check if user is student
 */
export function isStudent(userData) {
  return userData && userData.role === 'student' && userData.status === 'active';
}
