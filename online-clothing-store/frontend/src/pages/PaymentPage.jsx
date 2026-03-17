import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getAdminSettings, uploadPaymentScreenshot } from '../services/api';

const PaymentPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get('orderId');
  const amount = searchParams.get('amount');
  const [order, setOrder] = useState(null);
  const [upiSettings, setUpiSettings] = useState({
    phonepe: { id: '', enabled: true },
    gpay:    { id: '', enabled: true },
    paytm:   { id: '', enabled: true },
    bhim:    { id: '', enabled: true },
  });
  const [paymentMethod, setPaymentMethod] = useState('PhonePe');
  const [paymentUploaded, setPaymentUploaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmationModal, setConfirmationModal] = useState(false);

  useEffect(() => {
    // Get order details from localStorage
    const currentOrder = localStorage.getItem('currentOrder');
    if (currentOrder) {
      setOrder(JSON.parse(currentOrder));
    }
    // Fetch UPI settings from admin
    loadUpiSettings();
  }, []);

  const loadUpiSettings = async () => {
    try {
      const res = await getAdminSettings();
      const upi = res.data?.upi || {};
      if (upi.phonepe && typeof upi.phonepe === 'object') {
        // New per-app format
        setUpiSettings({
          phonepe: { id: upi.phonepe?.id || '', enabled: upi.phonepe?.enabled ?? true },
          gpay:    { id: upi.gpay?.id    || '', enabled: upi.gpay?.enabled    ?? true },
          paytm:   { id: upi.paytm?.id  || '', enabled: upi.paytm?.enabled   ?? true },
          bhim:    { id: upi.bhim?.id   || '', enabled: upi.bhim?.enabled    ?? true },
        });
      } else {
        // Legacy single-id format — apply to all
        const legacyId = upi.id || upi.phonepe || '';
        setUpiSettings({
          phonepe: { id: legacyId, enabled: true },
          gpay:    { id: legacyId, enabled: true },
          paytm:   { id: legacyId, enabled: true },
          bhim:    { id: legacyId, enabled: true },
        });
      }
    } catch (error) {
      console.error('Error loading UPI settings:', error);
    }
  };

  const [copied, setCopied] = useState(null);

  const getUpiParams = (app) => {
    const upiId = upiSettings[app]?.id || '';
    const storeName = encodeURIComponent('Online Clothing Store');
    const txnNote = encodeURIComponent(`Order ${order?.orderNumber || ''}`);
    const amt = encodeURIComponent(amount || order?.totalAmount || '0');
    return { upiId, storeName, txnNote, amt };
  };

  const handlePayment = (app) => {
    const { upiId, storeName, txnNote, amt } = getUpiParams(app);
    const upiParams = `pa=${upiId}&pn=${storeName}&am=${amt}&cu=INR&tn=${txnNote}`;
    const intentPackages = {
      phonepe: 'com.phonepe.app',
      gpay:    'com.google.android.apps.nbu.paisa.user',
      paytm:   'net.one97.paytm',
      bhim:    'in.org.npci.upiapp',
    };
    const pkg = intentPackages[app];
    const link = pkg
      ? `intent://pay?${upiParams}#Intent;scheme=upi;package=${pkg};end`
      : `upi://pay?${upiParams}`;
    window.location.href = link;
  };

  const copyUpiId = (app) => {
    const id = upiSettings[app]?.id || '';
    navigator.clipboard.writeText(id).then(() => {
      setCopied(app);
      setTimeout(() => setCopied(null), 2500);
    });
  };

  const handleUploadPayment = async (e) => {
    e.preventDefault();
    const fileInput = e.target.querySelector('input[type="file"]');

    if (!fileInput.files.length) {
      alert('Please select a payment screenshot');
      return;
    }

    setUploading(true);
    try {
      await uploadPaymentScreenshot(order.id, fileInput.files[0], paymentMethod);
      setPaymentUploaded(true);
      setConfirmationModal(true);
      // Auto-hide modal after 3 seconds
      setTimeout(() => {
        setConfirmationModal(false);
      }, 3000);
    } catch (error) {
      alert('Error uploading payment: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  if (!order) {
    return <div className="flex items-center justify-center min-h-screen text-2xl">Loading...</div>;
  }

  return (
    <div className="min-h-screen container mx-auto px-4 py-8">
      <AnimatePresence>
        {/* Confirmation Modal */}
        {confirmationModal && (
          <motion.div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-white p-8 rounded-lg shadow-2xl max-w-sm w-full text-center"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
            >
              <div className="text-5xl mb-4">✅</div>
              <h2 className="text-2xl font-bold mb-2">Order Confirmed!</h2>
              <p className="text-gray-600 mb-4">Your payment has been received successfully.</p>
              <p className="text-sm text-gray-500">Order Number: {order.orderNumber}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {!paymentUploaded ? (
          <>
            <h1 className="text-3xl font-bold mb-6 text-center">Complete Your Payment</h1>

            <div className="mb-8 p-4 bg-gray-50 rounded-lg">
              <h2 className="text-xl font-bold mb-4">Order Summary</h2>
              <div className="space-y-2">
                <p><strong>Order Number:</strong> {order.orderNumber}</p>
                <p><strong>Total Amount:</strong> ₹{order.totalAmount}</p>
                <p><strong>Customer:</strong> {order.customerName}</p>
                <p><strong>Mobile:</strong> {order.mobileNumber}</p>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-bold mb-4">Step 1: Pay via UPI</h2>

              {/* Amount row */}
              <div className="mb-5 p-4 bg-green-50 border border-green-200 rounded-xl text-center">
                <p className="text-3xl font-bold text-green-700">₹{amount || order?.totalAmount}</p>
                <p className="text-sm text-gray-500 mt-1">Choose your UPI app below to pay</p>
              </div>

              {/* Per-app cards — only show enabled apps */}
              {[
                { key: 'phonepe', label: 'PhonePe',     icon: '📱', appLabel: 'PhonePe',   bg: 'bg-purple-600 hover:bg-purple-700' },
                { key: 'gpay',   label: 'Google Pay',   icon: '🔵', appLabel: 'GooglePay',  bg: 'bg-blue-500 hover:bg-blue-600' },
                { key: 'paytm',  label: 'Paytm',        icon: '💳', appLabel: 'Paytm',      bg: 'bg-sky-500 hover:bg-sky-600' },
                { key: 'bhim',   label: 'BHIM / Other', icon: '🏦', appLabel: 'BHIM',       bg: 'bg-orange-500 hover:bg-orange-600' },
              ]
                .filter(({ key }) => upiSettings[key]?.enabled && upiSettings[key]?.id)
                .map(({ key, label, icon, appLabel, bg }) => (
                  <div key={key} className="mb-3 p-4 border rounded-xl bg-gray-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold flex items-center gap-2">
                        <span className="text-xl">{icon}</span> {label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm text-gray-600">{upiSettings[key].id}</span>
                        <button
                          type="button"
                          onClick={() => copyUpiId(key)}
                          className={`text-xs font-semibold px-2 py-1 rounded border transition-colors ${
                            copied === key
                              ? 'bg-green-500 text-white border-green-500'
                              : 'bg-white text-blue-600 border-blue-300 hover:bg-blue-50'
                          }`}
                        >
                          {copied === key ? '✓' : 'Copy'}
                        </button>
                      </div>
                    </div>
                    <motion.button
                      onClick={() => { setPaymentMethod(appLabel); handlePayment(key); }}
                      className={`w-full py-2.5 ${bg} text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2`}
                      whileTap={{ scale: 0.97 }}
                    >
                      {icon} Pay ₹{amount || order?.totalAmount} with {label}
                    </motion.button>
                  </div>
                ))
              }

              {/* If no apps configured yet */}
              {['phonepe','gpay','paytm','bhim'].every(k => !upiSettings[k]?.enabled || !upiSettings[k]?.id) && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm text-center">
                  No UPI apps configured yet. Please contact the store admin.
                </div>
              )}

              {/* Manual tip */}
              <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                <strong>Tip:</strong> If you see a ₹2000 QR limit error, copy the UPI ID, open your app manually → Pay to UPI ID, paste it and enter ₹{amount || order?.totalAmount}.
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-bold mb-4">Step 2: Upload Payment Screenshot</h2>
              <form onSubmit={handleUploadPayment} className="p-4 bg-gray-50 rounded-lg border">
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-black"
                  >
                    <option value="PhonePe">PhonePe</option>
                    <option value="GooglePay">Google Pay</option>
                    <option value="Paytm">Paytm</option>
                    <option value="Manual">Manual Payment</option>
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Screenshot</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full px-4 py-2 border rounded-lg"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full bg-green-600 text-white py-2 rounded-lg font-bold hover:bg-green-700 disabled:bg-gray-400"
                >
                  {uploading ? 'Uploading...' : 'Upload Screenshot'}
                </button>
              </form>
            </div>

            <div className="text-center text-gray-600 text-sm">
              <p>After completing the payment on your UPI app, take a screenshot and upload it above to confirm your order.</p>
            </div>
          </>
        ) : (
          <div className="text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h1 className="text-3xl font-bold mb-4 text-green-600">Order Confirmed!</h1>
            <p className="text-gray-600 mb-6">Your payment has been received. Your order is now being processed.</p>
            
            <div className="mb-8 p-4 bg-green-50 rounded-lg">
              <p className="text-lg"><strong>Order Number:</strong> {order.orderNumber}</p>
              <p className="text-lg"><strong>Amount:</strong> ₹{order.totalAmount}</p>
            </div>

            <div className="space-y-3">
              <motion.button
                onClick={() => navigate('/')}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                🛍️ Shop More
              </motion.button>

              <motion.button
                onClick={() => navigate(`/orders?mobile=${order.mobileNumber}`)}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-bold hover:bg-purple-700"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                📋 Track Your Order
              </motion.button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default PaymentPage;
