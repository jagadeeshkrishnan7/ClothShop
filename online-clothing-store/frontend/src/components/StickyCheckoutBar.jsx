import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';

const StickyCheckoutBar = () => {
  const { cart, getTotalItems, getTotalPrice, setIsCartOpen } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const totalItems = getTotalItems();
  const totalPrice = getTotalPrice();

  // Hide on cart and payment pages — they already have full checkout UI
  const hideOnPaths = ['/cart', '/payment'];
  const shouldHide = hideOnPaths.some((p) => location.pathname.startsWith(p));

  return (
    <AnimatePresence>
      {totalItems > 0 && !shouldHide && (
        <motion.div
          className="fixed bottom-0 left-0 right-0 z-[1000] px-4 pb-4 pointer-events-none"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        >
          <div
            className="max-w-2xl mx-auto bg-black text-white rounded-2xl shadow-2xl flex items-center justify-between px-5 py-3 pointer-events-auto gap-4"
            style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.35)' }}
          >
            {/* Left — cart summary */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="flex items-center gap-3 flex-1 min-w-0 text-left hover:opacity-80 transition-opacity"
            >
              <div className="relative flex-shrink-0">
                <span className="text-2xl">🛒</span>
                <span className="absolute -top-1 -right-2 bg-green-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                  {totalItems}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-400 leading-none mb-0.5">
                  {totalItems} item{totalItems > 1 ? 's' : ''} in cart
                </p>
                <p className="font-bold text-base leading-none truncate">₹{totalPrice.toLocaleString('en-IN')}</p>
              </div>
            </button>

            {/* Right — checkout CTA */}
            <motion.button
              onClick={() => navigate('/cart')}
              className="flex-shrink-0 bg-green-500 hover:bg-green-400 text-white font-bold px-5 py-2.5 rounded-xl transition-colors text-sm flex items-center gap-2"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              Checkout
              <span className="text-base">→</span>
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default StickyCheckoutBar;
