import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = ({ theme }) => {
  const { getTotalItems, setIsCartOpen } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav
      className="sticky top-0 z-50 shadow-md"
      style={{ backgroundColor: theme?.colors?.primary || '#000' }}
    >
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" onClick={() => setMobileMenuOpen(false)}>
          <motion.div
            className="text-white text-2xl font-bold"
            whileHover={{ scale: 1.05 }}
          >
            {theme?.storeName || 'FASHION STORE'}
          </motion.div>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex gap-8 text-white">
          <Link to="/" className="hover:text-gray-300 transition">Home</Link>
          <Link to="/orders" className="hover:text-gray-300 transition">Track Orders</Link>
          <Link to="/admin" className="hover:text-gray-300 transition">Admin</Link>
        </div>

        {/* Right side: cart + hamburger */}
        <div className="flex items-center gap-3">
          {/* Cart Icon */}
          <motion.button
            className="relative text-white text-2xl"
            whileHover={{ scale: 1.1 }}
            onClick={() => setIsCartOpen(true)}
          >
            🛒
            {getTotalItems() > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">
                {getTotalItems()}
              </span>
            )}
          </motion.button>

          {/* Hamburger — mobile only */}
          <button
            className="md:hidden text-white focus:outline-none"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            <div className="w-6 flex flex-col gap-1.5">
              <span className={`block h-0.5 bg-white transition-all duration-300 ${mobileMenuOpen ? 'rotate-45 translate-y-2' : ''}`} />
              <span className={`block h-0.5 bg-white transition-all duration-300 ${mobileMenuOpen ? 'opacity-0' : ''}`} />
              <span className={`block h-0.5 bg-white transition-all duration-300 ${mobileMenuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
            </div>
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden"
            style={{ backgroundColor: theme?.colors?.primary || '#000' }}
          >
            <div className="flex flex-col px-4 pb-4 gap-4 border-t border-white border-opacity-20 pt-3">
              <Link to="/" className="text-white text-lg hover:text-gray-300 transition" onClick={() => setMobileMenuOpen(false)}>🏠 Home</Link>
              <Link to="/orders" className="text-white text-lg hover:text-gray-300 transition" onClick={() => setMobileMenuOpen(false)}>📦 Track Orders</Link>
              <Link to="/admin" className="text-white text-lg hover:text-gray-300 transition" onClick={() => setMobileMenuOpen(false)}>⚙️ Admin</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
