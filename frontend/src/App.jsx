import React, { useEffect, useState } from 'react';
import { apiRequest } from './api';
import { Icon } from './components/Icons';
import Toast from './components/Toast';
import AuthPage from './pages/AuthPage';
import CatalogPage from './pages/CatalogPage';
import CartPage from './pages/CartPage';
import OrdersPage from './pages/OrdersPage';
import ProfilePage from './pages/ProfilePage';
import AdminBooksPage from './pages/AdminBooksPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import AdminReportsPage from './pages/AdminReportsPage';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [tab, setTab] = useState('catalog');
  const [cartCount, setCartCount] = useState(0);
  const [cartPop, setCartPop] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  const notify = (message, type = 'success') => setToast({ message, type });

  const refreshCartCount = async (shouldPop = false) => {
    if (!localStorage.getItem('token')) return;
    try {
      const cart = await apiRequest('/cart');
      const count = cart.items.reduce((sum, i) => sum + i.quantity, 0);
      setCartCount(count);
      if (shouldPop && count > 0) {
        setCartPop(false);
        setTimeout(() => setCartPop(true), 10);
      }
    } catch {
      setCartCount(0);
    }
  };

  useEffect(() => {
    if (user) refreshCartCount(false);
  }, [user]);

  const handleAuthSuccess = (token, loggedUser) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(loggedUser));
    setUser(loggedUser);
    setTab('catalog');
    notify(`Welcome back, ${loggedUser.first_name}!`);
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setCartCount(0);
    notify('Signed out and cleared cart.');
  };

  if (!user) {
    return (
      <div>
        <div className="container" style={{ marginTop: 0, marginBottom: 0 }}>
          <AuthPage onAuthSuccess={handleAuthSuccess} />
        </div>
        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    );
  }

  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}` || user.username?.[0] || 'U';

  return (
    <div>
      <header className="navbar">
        <div className="navbar-brand">
          <div className="brand-mark">
            <Icon name="book" size={18} />
          </div>
          <span>Alexandria Bookstore</span>
        </div>

        <nav className="nav-links">
          <button className={`nav-btn ${tab === 'catalog' ? 'active' : ''}`} onClick={() => setTab('catalog')}>
            <Icon name="search" size={15} />
            Catalog
          </button>
          <button className={`nav-btn ${tab === 'cart' ? 'active' : ''}`} onClick={() => setTab('cart')}>
            <Icon name="cart" size={15} />
            Cart
            {cartCount > 0 && (
              <span className={`nav-count ${cartPop ? 'pop' : ''}`}>{cartCount}</span>
            )}
          </button>
          <button className={`nav-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
            <Icon name="package" size={15} />
            Orders
          </button>
          <button className={`nav-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
            <Icon name="user" size={15} />
            Profile
          </button>

          {user.role === 'Admin' && (
            <>
              <span className="nav-divider" />
              <button className={`nav-btn admin-tab ${tab === 'admin-books' ? 'active' : ''}`} onClick={() => setTab('admin-books')}>
                <Icon name="layers" size={15} />
                Inventory
              </button>
              <button className={`nav-btn admin-tab ${tab === 'admin-orders' ? 'active' : ''}`} onClick={() => setTab('admin-orders')}>
                <Icon name="truck" size={15} />
                Restocks
              </button>
              <button className={`nav-btn admin-tab ${tab === 'admin-reports' ? 'active' : ''}`} onClick={() => setTab('admin-reports')}>
                <Icon name="chart" size={15} />
                Reports
              </button>
            </>
          )}

          <span className="nav-divider" />
          <button
            className="nav-btn theme-btn"
            onClick={toggleTheme}
            title={theme === 'light' ? 'Switch to Obsidian Dark Mode' : 'Switch to Ivory Light Mode'}
            aria-label="Toggle theme"
          >
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={15} />
          </button>
          <span className="user-pill">
            <span className="avatar-sm">{initials}</span>
            {user.username}
          </span>
          <button className="nav-btn logout-btn" onClick={handleLogout} title="Logout (clears cart)">
            <Icon name="logout" size={15} />
            Logout
          </button>
        </nav>
      </header>

      <main className="container">
        <div key={tab} className="page-transition">
          {tab === 'catalog' && <CatalogPage onCartUpdated={() => refreshCartCount(true)} notify={notify} />}
          {tab === 'cart' && (
            <CartPage
              onCartUpdated={() => refreshCartCount(false)}
              onGoCatalog={() => setTab('catalog')}
              onGoOrders={() => setTab('orders')}
              notify={notify}
            />
          )}
          {tab === 'orders' && <OrdersPage onGoCatalog={() => setTab('catalog')} />}
          {tab === 'profile' && (
            <ProfilePage
              notify={notify}
              onProfileUpdated={(updated) => {
                localStorage.setItem('user', JSON.stringify(updated));
                setUser(updated);
              }}
            />
          )}
          {tab === 'admin-books' && user.role === 'Admin' && <AdminBooksPage notify={notify} />}
          {tab === 'admin-orders' && user.role === 'Admin' && <AdminOrdersPage notify={notify} />}
          {tab === 'admin-reports' && user.role === 'Admin' && <AdminReportsPage notify={notify} />}
        </div>
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
