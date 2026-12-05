/**
 * CAMPEESHO Wishlist Module
 */

import { db, auth } from '../firebase-config.js';
import { showToast } from './utils.js';

/**
 * Get current user's wishlist IDs
 */
export async function getWishlistIds() {
  const user = auth.currentUser;
  if (!user) return [];
  try {
    const doc = await db.collection('users').doc(user.uid).get();
    if (!doc.exists) return [];
    return doc.data().wishlist || [];
  } catch (e) {
    console.warn('Wishlist fetch failed:', e);
    return [];
  }
}

/**
 * Toggle a listing in the wishlist
 */
export async function toggleWishlist(listingId) {
  const user = auth.currentUser;
  if (!user) {
    showToast('Please login to use wishlist', 'warning');
    window.location.href = '/pages/auth/login.html';
    return false;
  }

  const userRef = db.collection('users').doc(user.uid);
  const doc = await userRef.get();
  if (!doc.exists) throw new Error('User profile not found');

  const wishlist = doc.data().wishlist || [];
  const index = wishlist.indexOf(listingId);

  if (index === -1) {
    wishlist.push(listingId);
    await userRef.update({ wishlist });
    try {
      await db.collection('listings').doc(listingId).update({
        wishlistCount: firebase.firestore.FieldValue.increment(1)
      });
    } catch (_) {}
    showToast('Added to wishlist', 'success');
    return true;
  } else {
    wishlist.splice(index, 1);
    await userRef.update({ wishlist });
    try {
      await db.collection('listings').doc(listingId).update({
        wishlistCount: firebase.firestore.FieldValue.increment(-1)
      });
    } catch (_) {}
    showToast('Removed from wishlist', 'info');
    return false;
  }
}

/**
 * Fetch full wishlist products
 */
export async function getWishlistProducts() {
  const ids = await getWishlistIds();
  if (!ids.length) return [];

  const products = [];
  const chunks = [];
  for (let i = 0; i < ids.length; i += 10) {
    chunks.push(ids.slice(i, i + 10));
  }

  for (const chunk of chunks) {
    const snap = await db.collection('listings')
      .where(firebase.firestore.FieldPath.documentId(), 'in', chunk)
      .get();
    snap.docs.forEach(d => products.push({ id: d.id, ...d.data() }));
  }
  return products;
}

if (typeof window !== 'undefined') {
  window.toggleWishlist = async (id) => {
    try {
      await toggleWishlist(id);
    } catch (e) {
      showToast(e.message || 'Could not update wishlist', 'error');
    }
  };
}

export function init() {}
