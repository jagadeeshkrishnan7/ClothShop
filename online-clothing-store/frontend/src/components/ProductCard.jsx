import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper';
import { IMAGE_BASE } from '../services/api';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const ProductCard = ({ product }) => {
  const { cart, addToCart, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();

  // Find this product in cart
  const cartItem = cart.find((item) => item.id === product.id);
  const qtyInCart = cartItem ? cartItem.quantity : 0;
  const [swiperRef, setSwiperRef] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [modalIndex, setModalIndex] = useState(0);

  // when swiper changes slide, update index so counter stays accurate even on homepage
  const handleSlideChange = (swiper) => {
    setCurrentImageIndex(swiper.activeIndex);
  };

  // Handle both single image and multiple images format
  const images = product.images && product.images.length > 0
    ? product.images
    : product.image
    ? [product.image]
    : [];

  const getImageUrl = (imagePath) => {
    if (!imagePath) return 'https://via.placeholder.com/300x200?text=' + product.name;
    const base = imagePath.startsWith('http') ? '' : IMAGE_BASE;
    let url = base + imagePath;
    if (product.updatedAt) url += `?v=${new Date(product.updatedAt).getTime()}`;
    return url;
  };

  const openModal = (index) => {
    setModalIndex(index);
    setShowImageModal(true);
  };

  const closeModal = () => setShowImageModal(false);

  const goPrev = useCallback(() => {
    setModalIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }, [images.length]);

  const goNext = useCallback(() => {
    setModalIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }, [images.length]);

  // Keyboard navigation
  useEffect(() => {
    if (!showImageModal) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [showImageModal, goPrev, goNext]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (showImageModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showImageModal]);

  return (
    <>
      <motion.div
        className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300"
        whileHover={{ y: -5 }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Image Carousel */}
        <div className="relative bg-gray-200 h-48 group">
          {images.length > 0 ? (
            <Swiper
              modules={[Navigation, Pagination, Autoplay]}
              spaceBetween={0}
              slidesPerView={1}
              navigation={images.length > 1}
              pagination={{ clickable: true }}
              autoplay={images.length > 1 ? { delay: 4000 } : false}
              className="h-full"
              onSwiper={setSwiperRef}
              onSlideChange={handleSlideChange}
            >
              {images.map((image, index) => (
                <SwiperSlide key={index} className="flex items-center justify-center">
                  <img
                    src={getImageUrl(image)}
                    alt={`${product.name} - ${index + 1}`}
                    className="w-full h-full object-cover cursor-zoom-in"
                    onClick={() => openModal(index)}
                  />
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-300">
              <img
                src={'https://via.placeholder.com/300x200?text=' + product.name}
                alt={product.name}
                className="w-full h-full object-cover cursor-zoom-in"
                onClick={() => openModal(0)}
              />
            </div>
          )}

          {/* Zoom hint overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
            <div className="bg-black bg-opacity-40 rounded-full p-2">
              <span className="text-white text-xl">🔍</span>
            </div>
          </div>

          {/* Stock Badge */}
          {product.stock > 0 && (
            <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded text-xs font-bold z-10">
              In Stock
            </div>
          )}
          {product.stock === 0 && (
            <div className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded text-xs font-bold z-10">
              Out of Stock
            </div>
          )}

          {/* Image Counter */}
          {images.length > 1 && (
            <div className="absolute bottom-2 left-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs z-10">
              {currentImageIndex + 1} / {images.length}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2">
            {product.name}
          </h3>
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">
            {product.description}
          </p>

          {/* Price */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-2xl font-bold text-gray-900">
              ₹{product.price}
            </span>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
              {product.category}
            </span>
          </div>

          {/* Add to Cart / Quantity Counter */}
          <AnimatePresence mode="wait">
            {qtyInCart === 0 ? (
              <motion.button
                key="add"
                onClick={() => addToCart(product)}
                disabled={product.stock === 0}
                className={`w-full py-2 rounded font-bold text-white transition-colors duration-200 ${
                  product.stock > 0
                    ? 'bg-black hover:bg-gray-800 active:bg-gray-900'
                    : 'bg-gray-400 cursor-not-allowed'
                }`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                whileHover={product.stock > 0 ? { scale: 1.02 } : {}}
                whileTap={product.stock > 0 ? { scale: 0.98 } : {}}
              >
                {product.stock > 0 ? '🛒 Add to Cart' : 'Out of Stock'}
              </motion.button>
            ) : (
              <motion.div
                key="counter"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="space-y-2"
              >
                {/* Qty counter row */}
                <div className="flex items-center justify-between bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                  <motion.button
                    onClick={() => updateQuantity(product.id, qtyInCart - 1)}
                    className="w-10 h-10 flex items-center justify-center text-xl font-bold text-gray-700 hover:bg-red-100 hover:text-red-600 transition-colors"
                    whileTap={{ scale: 0.9 }}
                  >
                    −
                  </motion.button>
                  <span className="flex-1 text-center font-bold text-lg text-gray-900">
                    {qtyInCart}
                  </span>
                  <motion.button
                    onClick={() => updateQuantity(product.id, qtyInCart + 1)}
                    className="w-10 h-10 flex items-center justify-center text-xl font-bold text-gray-700 hover:bg-green-100 hover:text-green-600 transition-colors"
                    whileTap={{ scale: 0.9 }}
                  >
                    +
                  </motion.button>
                </div>

                {/* Checkout button */}
                <motion.button
                  onClick={() => navigate('/cart')}
                  className="w-full py-2 rounded font-bold text-white bg-green-600 hover:bg-green-700 active:bg-green-800 transition-colors duration-200"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Checkout →
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Fullscreen Image Lightbox */}
      <AnimatePresence>
        {showImageModal && (
          <motion.div
            className="fixed inset-0 z-[9999] flex flex-col"
            style={{ backgroundColor: 'rgba(0,0,0,0.95)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeModal}
          >
            {/* Top bar */}
            <div
              className="flex items-center justify-between px-4 py-3 flex-shrink-0"
              style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Back button */}
              <button
                onClick={closeModal}
                className="flex items-center gap-2 text-white hover:text-gray-300 transition-colors font-semibold text-base px-3 py-1 rounded-lg border border-gray-600 hover:border-gray-400"
              >
                ← Back
              </button>

              {/* Product info */}
              <div className="text-center flex-1 mx-4">
                <p className="text-white font-bold text-lg leading-tight">{product.name}</p>
                <p className="text-gray-400 text-sm">₹{product.price} &nbsp;·&nbsp; {product.category}</p>
              </div>

              {/* Close button */}
              <button
                onClick={closeModal}
                className="text-white hover:text-gray-300 transition-colors text-2xl w-9 h-9 flex items-center justify-center rounded-full border border-gray-600 hover:border-gray-400"
                title="Close (Esc)"
              >
                ✕
              </button>
            </div>

            {/* Main image area */}
            <div className="flex-1 flex items-center justify-center relative min-h-0 px-16">
              {/* Previous arrow */}
              {images.length > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); goPrev(); }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 text-white hover:text-gray-200 transition-all bg-black bg-opacity-50 hover:bg-opacity-80 rounded-full w-12 h-12 flex items-center justify-center text-3xl font-bold z-10 border border-gray-600 hover:border-gray-300"
                  title="Previous (← Arrow key)"
                >
                  ‹
                </button>
              )}

              <AnimatePresence mode="wait">
                <motion.img
                  key={modalIndex}
                  src={getImageUrl(images[modalIndex])}
                  alt={`${product.name} - ${modalIndex + 1}`}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-2xl select-none"
                  style={{ maxHeight: 'calc(100vh - 160px)' }}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.18 }}
                  onClick={(e) => e.stopPropagation()}
                  draggable={false}
                />
              </AnimatePresence>

              {/* Next arrow */}
              {images.length > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); goNext(); }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-white hover:text-gray-200 transition-all bg-black bg-opacity-50 hover:bg-opacity-80 rounded-full w-12 h-12 flex items-center justify-center text-3xl font-bold z-10 border border-gray-600 hover:border-gray-300"
                  title="Next (→ Arrow key)"
                >
                  ›
                </button>
              )}
            </div>

            {/* Bottom bar: counter + thumbnails */}
            <div
              className="flex-shrink-0 pb-4 pt-2"
              style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Counter */}
              <p className="text-center text-gray-400 text-sm mb-2">
                {modalIndex + 1} / {images.length}
                {images.length > 1 && (
                  <span className="ml-2 text-xs text-gray-500">· Use arrow keys or click arrows to navigate · Esc to close</span>
                )}
              </p>

              {/* Thumbnail strip */}
              {images.length > 1 && (
                <div className="flex gap-2 justify-center flex-wrap px-4">
                  {images.map((image, idx) => (
                    <button
                      key={idx}
                      onClick={() => setModalIndex(idx)}
                      className={`w-14 h-14 rounded-lg border-2 overflow-hidden transition-all duration-150 flex-shrink-0 ${
                        idx === modalIndex
                          ? 'border-white ring-2 ring-white scale-110'
                          : 'border-gray-600 hover:border-gray-300 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={getImageUrl(image)}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                        draggable={false}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ProductCard;
