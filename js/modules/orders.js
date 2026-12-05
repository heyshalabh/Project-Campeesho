/**
 * CAMPEESHO Orders Module
 * Offline payment: Cash at Pickup / Campus Handover
 */

import { db, auth } from '../firebase-config.js';
import { showToast } from './utils.js';

export async function createOrder(listingId, { message = '', paymentMethod = 'cash_at_pickup' } = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Please login to buy.');

  const listingDoc = await db.collection('listings').doc(listingId).get();
  if (!listingDoc.exists) throw new Error('Listing not found.');
  const listing = listingDoc.data();

  if (listing.status !== 'active') throw new Error('This item is no longer available.');
  if (listing.sellerId === user.uid) throw new Error('You cannot buy your own item.');
  if (listing.listingType === 'borrow') throw new Error('This is a borrow listing. Use the borrow flow.');

  const userDoc = await db.collection('users').doc(user.uid).get();
  const userData = userDoc.data();

  const order = {
    listingId,
    listingTitle: listing.title,
    listingImage: listing.images?.[0] || '',
    price: listing.price,
    negotiable: Boolean(listing.negotiable),
    buyerId: user.uid,
    buyerName: userData.fullName,
    buyerPhoto: userData.photoURL || '',
    buyerMobile: userData.mobile || '',
    sellerId: listing.sellerId,
    sellerName: listing.sellerName,
    universityId: listing.universityId,
    universityName: listing.universityName,
    message: message.trim(),
    paymentMethod,
    status: 'pending',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  const ref = await db.collection('orders').add(order);

  try {
    await db.collection('notifications').add({
      userId: listing.sellerId,
      type: 'new_order',
      title: 'New buy interest',
      body: `${userData.fullName} is interested in buying "${listing.title}".`,
      relatedId: ref.id,
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (_) {}

  return { id: ref.id, ...order };
}

export async function updateOrderStatus(orderId, status) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');

  const allowed = ['accepted', 'completed', 'cancelled'];
  if (!allowed.includes(status)) throw new Error('Invalid status');

  const ref = db.collection('orders').doc(orderId);
  const doc = await ref.get();
  if (!doc.exists) throw new Error('Order not found');
  const order = doc.data();

  if (order.sellerId !== user.uid && order.buyerId !== user.uid) {
    throw new Error('Not authorized');
  }

  await ref.update({
    status,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  if (status === 'completed' && order.sellerId === user.uid) {
    try {
      await db.collection('listings').doc(order.listingId).update({
        status: 'sold',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch (_) {}
  }

  return status;
}

export async function getMyOrders(as = 'buyer') {
  const user = auth.currentUser;
  if (!user) return [];

  const field = as === 'seller' ? 'sellerId' : 'buyerId';
  try {
    const snap = await db.collection('orders')
      .where(field, '==', user.uid)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) {
    console.warn(e);
    return [];
  }
}

export function init() {}
