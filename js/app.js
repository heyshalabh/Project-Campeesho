/**
 * CAMPEESHO Main Application Entry
 */

import { initAuth, getCurrentUser, getCurrentUserData, logout } from './modules/auth.js';
import { CATEGORIES, SAMPLE_IMAGES, formatPrice, initTheme, initRevealAnimations, showToast, getInitials } from './modules/utils.js';
import { fetchListings, renderProductCard } from './modules/listings.js';

// Initialize theme
initTheme();

// Initialize auth listener
initAuth((user, userData) => {
  console.log('Auth state:', user ? user.email : 'logged out', userData?.role);
});

// Profile button click
document.getElementById('profileBtn')?.addEventListener('click', () => {
  window.location.href = 'pages/profile.html';
});

// Render categories
function renderCategories() {
  const grid = document.getElementById('categoriesGrid');
  if (!grid) return;

  grid.innerHTML = CATEGORIES.map(cat => `
    <a href="pages/explore.html?category=${cat.id}" class="category-card">
      <div class="category-icon ${cat.class}">${cat.icon}</div>
      <h4>${cat.name}</h4>
    </a>
  `).join('');
}

// Demo products for when Firebase is not yet configured
function getDemoProducts() {
  // Keep only 6–8 realistic student-oriented sample products
  const names = [
    { name: 'Engineering Mathematics Vol. 1', cat: 'books', price: 350, condition: 'Good' },
    { name: 'Casio fx-991EX Calculator', cat: 'stationery', price: 890, condition: 'Like New' },
    { name: 'Wireless Earbuds (TWS)', cat: 'electronics', price: 1200, condition: 'Good' },
    { name: 'Data Structures & Algorithms Textbook', cat: 'books', price: 280, condition: 'Good' },
    { name: 'Electric Kettle 1.5L', cat: 'hostel', price: 650, condition: 'Good' },
    { name: 'Study Desk Organizer Set', cat: 'stationery', price: 450, condition: 'Brand New' },
    { name: 'Yoga Mat (6mm)', cat: 'sports', price: 500, condition: 'Like New' },
    { name: 'USB-C Power Bank 20000mAh', cat: 'electronics', price: 1100, condition: 'Good' }
  ];

  return names.map((item, i) => ({
    id: 'demo-' + i,
    title: item.name,
    price: item.price,
    category: item.cat,
    condition: item.condition,
    images: [SAMPLE_IMAGES[item.cat] || SAMPLE_IMAGES.others],
    sellerName: ['Aarav S.', 'Priya M.', 'Rohan K.', 'Ananya T.', 'Vikram P.'][i % 5],
    universityName: 'University Alpha',
    negotiable: i % 3 === 0,
    createdAt: new Date(Date.now() - i * 86400000)
  }));
}

function renderProductGrid(containerId, products) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!products || products.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <p>No products yet. Be the first to list something!</p>
        <a href="pages/sell.html" class="btn btn-primary btn-sm">Sell Now</a>
      </div>
    `;
    return;
  }

  container.innerHTML = products.map(p => renderProductCard(p)).join('');
}

async function loadHomepageProducts() {
  try {
    // Try real Firestore data first
    const listings = await fetchListings({ limit: 12, status: 'active' });
    
    if (listings && listings.length > 0) {
      renderProductGrid('recentProducts', listings.slice(0, 4));
      renderProductGrid('popularProducts', listings.slice(0, 4));
      renderProductGrid('dealsProducts', listings.filter(l => l.negotiable).slice(0, 4) || listings.slice(4, 8));
      renderProductGrid('recommendedProducts', listings.slice(0, 4));
    } else {
      // Demo data when no listings exist yet
      const demo = getDemoProducts();
      renderProductGrid('recentProducts', demo.slice(0, 4));
      renderProductGrid('popularProducts', demo.slice(2, 6));
      renderProductGrid('dealsProducts', demo.slice(4, 8));
      renderProductGrid('recommendedProducts', demo.slice(6, 10));
    }
  } catch (err) {
    console.warn('Using demo products (Firebase not configured or offline):', err.message);
    const demo = getDemoProducts();
    renderProductGrid('recentProducts', demo.slice(0, 4));
    renderProductGrid('popularProducts', demo.slice(2, 6));
    renderProductGrid('dealsProducts', demo.slice(4, 8));
    renderProductGrid('recommendedProducts', demo.slice(6, 10));
  }
}

// Search
document.getElementById('searchInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const q = e.target.value.trim();
    if (q) window.location.href = `pages/explore.html?q=${encodeURIComponent(q)}`;
  }
});

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
  renderCategories();
  loadHomepageProducts();
  initRevealAnimations();
});
