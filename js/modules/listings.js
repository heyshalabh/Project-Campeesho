/**
 * CAMPEESHO Listings Module — Buy & Sell Marketplace
 */

import { db, auth } from '../firebase-config.js';
import { formatPrice, timeAgo, showToast, CATEGORIES, CONDITIONS } from './utils.js';

/**
 * Fetch listings with filters (campus-isolated)
 */
export async function fetchListings({ 
  universityId = null, 
  category = null, 
  condition = null,
  minPrice = null,
  maxPrice = null,
  search = null,
  status = 'active',
  sort = 'newest',
  limit = 20,
  sellerId = null
} = {}) {
  let query = db.collection('listings');

  // Campus isolation — critical
  if (universityId) {
    query = query.where('universityId', '==', universityId);
  }

  if (status) query = query.where('status', '==', status);
  if (category) query = query.where('category', '==', category);
  if (condition) query = query.where('condition', '==', condition);
  if (sellerId) query = query.where('sellerId', '==', sellerId);

  // Ordering
  if (sort === 'newest') {
    query = query.orderBy('createdAt', 'desc');
  } else if (sort === 'price-low') {
    query = query.orderBy('price', 'asc');
  } else if (sort === 'price-high') {
    query = query.orderBy('price', 'desc');
  }

  query = query.limit(limit);

  const snap = await query.get();
  let listings = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  // Client-side search filter (Firestore full-text is limited)
  if (search) {
    const q = search.toLowerCase();
    listings = listings.filter(l => 
      l.title?.toLowerCase().includes(q) || 
      l.description?.toLowerCase().includes(q)
    );
  }

  if (minPrice != null) listings = listings.filter(l => l.price >= minPrice);
  if (maxPrice != null) listings = listings.filter(l => l.price <= maxPrice);

  return listings;
}

/**
 * Get single listing
 */
export async function getListing(id) {
  const doc = await db.collection('listings').doc(id).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

/**
 * Create a new listing
 */
export async function createListing(data) {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be logged in to sell.');

  const userDoc = await db.collection('users').doc(user.uid).get();
  if (!userDoc.exists) throw new Error('User profile not found.');
  
  const userData = userDoc.data();
  if (userData.role !== 'student' || userData.status !== 'active') {
    throw new Error('Only active students can create listings.');
  }

  const listing = {
    title: data.title.trim(),
    description: data.description.trim(),
    price: Number(data.price),
    category: data.category,
    condition: data.condition,
    negotiable: Boolean(data.negotiable),
    images: data.images || [],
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

/**
 * Update listing (owner only)
 */
export async function updateListing(id, updates) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');

  const doc = await db.collection('listings').doc(id).get();
  if (!doc.exists) throw new Error('Listing not found');
  
  const listing = doc.data();
  if (listing.sellerId !== user.uid) {
    throw new Error('You can only edit your own listings');
  }

  updates.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
  await db.collection('listings').doc(id).update(updates);
}

/**
 * Delete / mark sold
 */
export async function markAsSold(id) {
  await updateListing(id, { status: 'sold' });
}

export async function deleteListing(id) {
  await updateListing(id, { status: 'deleted' });
}

/**
 * Render a product card HTML
 */
export function renderProductCard(product) {
  const img = product.images?.[0] || 'https://via.placeholder.com/400x400?text=No+Image';
  const price = formatPrice(product.price);
  const condition = product.condition || 'Good';
  const negotiable = product.negotiable ? '<span class="product-badge">Negotiable</span>' : '';

  return `
    <article class="product-card" data-id="${product.id}">
      <a href="/pages/product.html?id=${product.id}">
        <div class="product-image-wrap">
          <img src="${img}" alt="${product.title || 'Product'}" loading="lazy">
          ${negotiable}
          <button class="product-wishlist" data-id="${product.id}" aria-label="Add to wishlist" onclick="event.preventDefault(); event.stopPropagation(); window.toggleWishlist && window.toggleWishlist('${product.id}')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
        </div>
        <div class="product-info">
          <h3 class="product-name">${product.title || 'Untitled'}</h3>
          <div class="product-price">${price}</div>
          <div class="product-meta">
            <span class="condition-tag">${condition}</span>
            <span>${product.sellerName || 'Seller'}</span>
          </div>
        </div>
      </a>
    </article>
  `;
}
