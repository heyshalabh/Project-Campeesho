/**
 * CAMPEESHO Borrow Module
 * Sellers define price + duration; buyers request to borrow.
 */

import { db, auth } from '../firebase-config.js';
import { showToast } from './utils.js';

export async function createBorrowListing(data) {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be logged in.');

  const userDoc = await db.collection('users').doc(user.uid).get();
  if (!userDoc.exists) throw new Error('User profile not found.');
  const userData = userDoc.data();
  if (userData.role !== 'student' || userData.status !== 'active') {
    throw new Error('Only active students can list items for borrow.');
  }

  const listing = {
    title: data.title.trim(),
    description: data.description.trim(),
    price: Number(data.pricePerDay),
    pricePerDay: Number(data.pricePerDay),
    minDays: Number(data.minDays) || 1,
    maxDays: Number(data.maxDays) || 30,
    listingType: 'borrow',
    category: data.category,
    condition: data.condition,
    images: data.images || [],
    negotiable: Boolean(data.negotiable),
    sellerId: user.uid,
    sellerName: userData.fullName,
    sellerPhoto: userData.photoURL || '',
    universityId: userData.universityId,
    universityName: userData.universityName,
    status: 'active',
    views: 0,
    wishlistCount: 0,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  const ref = await db.collection('listings').add(listing);
  return { id: ref.id, ...listing };
}

export async function requestBorrow(listingId, { startDate, endDate, message }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Please login to request a borrow.');

  const listingDoc = await db.collection('listings').doc(listingId).get();
  if (!listingDoc.exists) throw new Error('Listing not found.');
  const listing = listingDoc.data();

  if (listing.listingType !== 'borrow' && listing.pricePerDay == null) {
    throw new Error('This item is not available for borrowing.');
  }
  if (listing.sellerId === user.uid) throw new Error('You cannot borrow your own item.');
  if (listing.status !== 'active') throw new Error('This item is no longer available.');

  const userDoc = await db.collection('users').doc(user.uid).get();
  const userData = userDoc.data();

  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
  const pricePerDay = listing.pricePerDay || listing.price;
  const totalPrice = days * pricePerDay;

  if (listing.minDays && days < listing.minDays) {
    throw new Error(`Minimum borrow duration is ${listing.minDays} day(s).`);
  }
  if (listing.maxDays && days > listing.maxDays) {
    throw new Error(`Maximum borrow duration is ${listing.maxDays} day(s).`);
  }

  const request = {
    listingId,
    listingTitle: listing.title,
    listingImage: listing.images?.[0] || '',
    ownerId: listing.sellerId,
    ownerName: listing.sellerName,
    requesterId: user.uid,
    requesterName: userData.fullName,
    requesterPhoto: userData.photoURL || '',
    universityId: listing.universityId,
    startDate: firebase.firestore.Timestamp.fromDate(start),
    endDate: firebase.firestore.Timestamp.fromDate(end),
    days,
    pricePerDay,
    totalPrice,
    message: (message || '').trim(),
    status: 'pending',
    paymentMethod: 'cash_at_pickup',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  const ref = await db.collection('borrowRequests').add(request);

  try {
    await db.collection('notifications').add({
      userId: listing.sellerId,
      type: 'borrow_request',
      title: 'New borrow request',
      body: `${userData.fullName} wants to borrow "${listing.title}" for ${days} day(s).`,
      relatedId: ref.id,
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (_) {}

  return { id: ref.id, ...request };
}

export async function respondToBorrowRequest(requestId, accept) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');

  const ref = db.collection('borrowRequests').doc(requestId);
  const doc = await ref.get();
  if (!doc.exists) throw new Error('Request not found');
  const req = doc.data();
  if (req.ownerId !== user.uid) throw new Error('Only the owner can respond');
  if (req.status !== 'pending') throw new Error('Request already handled');

  const newStatus = accept ? 'accepted' : 'rejected';
  await ref.update({
    status: newStatus,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  try {
    await db.collection('notifications').add({
      userId: req.requesterId,
      type: 'borrow_response',
      title: accept ? 'Borrow request accepted' : 'Borrow request declined',
      body: accept
        ? `Your request for "${req.listingTitle}" was accepted. Arrange pickup on campus.`
        : `Your request for "${req.listingTitle}" was declined.`,
      relatedId: requestId,
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (_) {}

  return newStatus;
}

export async function fetchBorrowListings({ universityId = null, category = null, limit = 20 } = {}) {
  let query = db.collection('listings').where('status', '==', 'active');

  if (universityId) query = query.where('universityId', '==', universityId);
  if (category) query = query.where('category', '==', category);

  query = query.orderBy('createdAt', 'desc').limit(limit * 2);

  const snap = await query.get();
  let listings = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  listings = listings.filter(l => l.listingType === 'borrow' || l.pricePerDay != null);
  return listings.slice(0, limit);
}

export async function getMyBorrowRequests(role = 'all') {
  const user = auth.currentUser;
  if (!user) return [];

  const results = [];
  if (role === 'owner' || role === 'all') {
    try {
      const snap = await db.collection('borrowRequests')
        .where('ownerId', '==', user.uid)
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get();
      snap.docs.forEach(d => results.push({ id: d.id, ...d.data(), _role: 'owner' }));
    } catch (e) { console.warn(e); }
  }
  if (role === 'requester' || role === 'all') {
    try {
      const snap = await db.collection('borrowRequests')
        .where('requesterId', '==', user.uid)
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get();
      snap.docs.forEach(d => results.push({ id: d.id, ...d.data(), _role: 'requester' }));
    } catch (e) { console.warn(e); }
  }
  const seen = new Set();
  return results.filter(r => {
    if (seen.has(r.id)) return false;
    seen.add(r.id);
    return true;
  });
}

export function init() {}
