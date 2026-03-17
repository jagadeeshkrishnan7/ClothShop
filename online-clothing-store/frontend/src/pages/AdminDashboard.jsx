import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, {
  getProducts,
  getCategories,
  addProduct,
  updateProduct,
  deleteProduct,
  addCategory,
  deleteCategory,
  getTheme,
  updateTheme,
  getAds,
  addAd,
  updateAd,
  deleteAd,
  getAdminSettings,
  updateAdminSettings,
  IMAGE_BASE
} from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('products');
  const [ordersList, setOrdersList] = useState([]);
  const [settings, setSettings] = useState({ users: [], upi: {} });
  const [upiForm, setUpiForm] = useState({
    phonepe: { id: '', enabled: true },
    gpay:    { id: '', enabled: true },
    paytm:   { id: '', enabled: true },
    bhim:    { id: '', enabled: true },
  });
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ads, setAds] = useState(null);
  const [editingAd, setEditingAd] = useState(null);
  const [adForm, setAdForm] = useState({ title: '', link: '', image: '', adFile: null });
  const [theme, setTheme] = useState(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image: '',
    stock: '',
    image1: null,
    image2: null,
    image3: null,
    image4: null,
    image5: null,
    files: [],
    existingImages: [],
    imagesToKeep: []  // Track which existing images to keep
  });
  const [categoryForm, setCategoryForm] = useState({ name: '', icon: '', image: '', file: null });
  const [themeForm, setThemeForm] = useState({});
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [orderForm, setOrderForm] = useState({
    customerName: '',
    mobileNumber: '',
    address: '',
    totalAmount: '',
    items: [] // array of {id, name, price, quantity}
  });

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin');
      return;
    }
    loadData();
    loadSettings();
    loadOrders();
  }, []);

  const loadData = async () => {
    try {
      const [productsRes, categoriesRes, adsRes, themeRes] = await Promise.all([
        getProducts(),
        getCategories(),
        getAds(),
        getTheme()
      ]);
      setProducts(productsRes.data);
      setCategories(categoriesRes.data);
      setAds(adsRes.data);
      setTheme(themeRes.data);
      setThemeForm(themeRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      const res = await getAdminSettings();
      setSettings(res.data);
      syncUpiForm(res.data?.upi);
    } catch (err) {
      console.error('Error loading settings', err);
    }
  };

  const loadOrders = async () => {
    try {
      const res = await api.get('/admin/orders');
      setOrdersList(res.data);
    } catch (err) {
      console.error('Error loading orders', err);
    }
  };

  // order editing helpers
  const handleEditOrder = (order) => {
    setEditingOrder(order);
    setOrderForm({
      customerName: order.customerName,
      mobileNumber: order.mobileNumber,
      address: order.address,
      totalAmount: order.totalAmount,
      items: Array.isArray(order.items) ? order.items : []
    });
  };

  // Calculate total from items
  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2);
  };

  const handleAddItem = () => {
    const newItems = [...orderForm.items, { id: Date.now(), name: '', price: 0, quantity: 1 }];
    const newTotal = calculateTotal(newItems);
    setOrderForm({ ...orderForm, items: newItems, totalAmount: newTotal });
  };

  const handleRemoveItem = (itemId) => {
    const newItems = orderForm.items.filter(item => item.id !== itemId);
    const newTotal = calculateTotal(newItems);
    setOrderForm({ ...orderForm, items: newItems, totalAmount: newTotal });
  };

  const handleUpdateItem = (itemId, field, value) => {
    const newItems = orderForm.items.map(item =>
      item.id === itemId ? { ...item, [field]: field === 'quantity' || field === 'price' ? parseFloat(value) : value } : item
    );
    const newTotal = calculateTotal(newItems);
    setOrderForm({ ...orderForm, items: newItems, totalAmount: newTotal });
  };

  const handleUpdateOrder = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        customerName: orderForm.customerName,
        mobileNumber: orderForm.mobileNumber,
        address: orderForm.address,
        totalAmount: parseFloat(orderForm.totalAmount),
        items: orderForm.items
      };
      await api.put(`/admin/orders/${editingOrder.id}`, payload);
      setEditingOrder(null);
      loadOrders();
      alert('Order updated successfully');
    } catch (error) {
      alert('Error updating order: ' + error.message);
    }
  };

  const handleCancelEdit = () => {
    setEditingOrder(null);
  };

  const handleDeleteOrder = async (orderId) => {
    if (window.confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      try {
        await api.delete(`/admin/orders/${orderId}`);
        loadOrders();
        alert('Order deleted successfully');
      } catch (error) {
        alert('Error deleting order: ' + error.message);
      }
    }
  };

  // Product handlers
  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      Object.entries(productForm).forEach(([key, value]) => {
        if (key === 'image1' || key === 'image2' || key === 'image3' || key === 'image4' || key === 'image5' || key === 'files') return;
        formData.append(key, value);
      });
      
      // Add images from 5 separate upload fields
      const imageFiles = [productForm.image1, productForm.image2, productForm.image3, productForm.image4, productForm.image5].filter(f => f);
      imageFiles.forEach((file) => {
        formData.append('images', file);
      });
      
      await addProduct(formData);
      setProductForm({
        name: '',
        description: '',
        price: '',
        category: '',
        image: '',
        stock: '',
        image1: null,
        image2: null,
        image3: null,
        image4: null,
        image5: null,
        files: [],
        existingImages: [],
        imagesToKeep: []
      });
      loadData();
      alert('Product added successfully!');
    } catch (error) {
      console.error('Add error:', error);
      alert('Error adding product: ' + error.message);
    }
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      Object.entries(productForm).forEach(([key, value]) => {
        if (['files', 'image1', 'image2', 'image3', 'image4', 'image5', 'existingImages', 'imagesToKeep'].includes(key)) return;
        formData.append(key, value);
      });
      
      // Always include list of images to keep (may be empty array if user removed all)
      if (productForm.imagesToKeep) {
        formData.append('keepImages', JSON.stringify(productForm.imagesToKeep));
      }

      // Add new image files (will append on backend)
      const imageFiles = [productForm.image1, productForm.image2, productForm.image3, productForm.image4, productForm.image5].filter(f => f);
      imageFiles.forEach((file) => {
        formData.append('images', file);
      });
      
      await updateProduct(editingProduct.id, formData);
      setProductForm({
        name: '',
        description: '',
        price: '',
        category: '',
        image: '',
        stock: '',
        image1: null,
        image2: null,
        image3: null,
        image4: null,
        image5: null,
        files: [],
        existingImages: [],
        imagesToKeep: []
      });
      setEditingProduct(null);
      loadData();
      alert('Product updated successfully!');
    } catch (error) {
      console.error('Update error:', error);
      alert('Error updating product: ' + error.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await deleteProduct(id);
        loadData();
        alert('Product deleted successfully!');
      } catch (error) {
        alert('Error deleting product: ' + error.message);
      }
    }
  };

  // Category handlers
  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      Object.entries(categoryForm).forEach(([key, value]) => {
        if (key === 'file') return;
        formData.append(key, value);
      });
      if (categoryForm.file) {
        formData.append('image', categoryForm.file);
      }
      await addCategory(formData);
      setCategoryForm({ name: '', icon: '', image: '', file: null });
      loadData();
      alert('Category added successfully!');
    } catch (error) {
      alert('Error adding category: ' + error.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await deleteCategory(id);
        loadData();
        alert('Category deleted successfully!');
      } catch (error) {
        alert('Error deleting category: ' + error.message);
      }
    }
  };

  // Theme handlers
  const handleUpdateTheme = async (e) => {
    e.preventDefault();
    try {
      await updateTheme(themeForm);
      loadData();
      alert('Theme updated successfully!');
    } catch (error) {
      alert('Error updating theme: ' + error.message);
    }
  };

  // Ad handlers
  const handleAddAd = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', adForm.title);
      formData.append('link', adForm.link);
      
      if (adForm.adFile) {
        // Upload with image file (multer will handle it)
        formData.append('image', adForm.adFile);
      } else if (adForm.image) {
        // Use URL if no file
        formData.append('image', adForm.image);
      }

      if (editingAd) {
        await updateAd(editingAd.id, formData);
        alert('Ad updated successfully!');
        setEditingAd(null);
      } else {
        await addAd(formData);
        alert('Ad added successfully!');
      }
      
      setAdForm({ title: '', link: '', image: '', adFile: null });
      loadData();
    } catch (error) {
      alert('Error: ' + error.message);
    }
  };

  const handleDeleteAd = async (id) => {
    if (window.confirm('Are you sure?')) {
      try {
        await deleteAd(id);
        loadData();
        alert('Ad deleted successfully!');
      } catch (error) {
        alert('Error deleting ad: ' + error.message);
      }
    }
  };

  const handleEditAd = (ad) => {
    setEditingAd(ad);
    setAdForm({
      title: ad.title || '',
      link: ad.link || '',
      image: ad.image || '',
      adFile: null
    });
  };

  const handleCancelEditAd = () => {
    setEditingAd(null);
    setAdForm({ title: '', link: '', image: '', adFile: null });
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin');
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen text-2xl">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-black text-white p-4 flex justify-between items-center sticky top-0 z-40">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-red-600 rounded hover:bg-red-700"
        >
          Logout
        </button>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-8 flex-wrap">
          {['home','products', 'categories', 'orders', 'settings', 'theme', 'ads', 'payments'].map((tab) => (
            <motion.button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded font-bold capitalize ${
                activeTab === tab
                  ? 'bg-black text-white'
                  : 'bg-white text-black hover:bg-gray-200'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {tab}
            </motion.button>
          ))}
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          {/* Home Tab */}
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6 text-center"
            >
              <h2 className="text-2xl font-bold mb-6">Welcome Admin</h2>
              {/* navigate to homepage in same tab so state refreshes */}
              <button
                onClick={() => navigate('/')}
                className="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700"
              >
                Go to Homepage
              </button>
            </motion.div>
          )}

          {/* Products Tab */}
          {activeTab === 'products' && (
            <motion.div
              key="products"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold mb-6">Manage Products</h2>

              {/* Add/Edit Product Form */}
              <form onSubmit={editingProduct ? handleUpdateProduct : handleAddProduct} className="mb-8 p-4 bg-gray-50 rounded-lg border">
                <h3 className="text-xl font-bold mb-4">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <input
                    type="text"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    placeholder="Product Name"
                    className="px-3 py-2 border rounded"
                    required
                  />
                  <input
                    type="text"
                    value={productForm.description}
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                    placeholder="Description"
                    className="px-3 py-2 border rounded"
                  />
                  <input
                    type="number"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="Price"
                    className="px-3 py-2 border rounded"
                    required
                  />
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="px-3 py-2 border rounded"
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {/* 5 Separate Image Upload Fields - each slot will display existing image if present */}
                  {[1, 2, 3, 4, 5].map((num, idx) => {
                    const fieldName = `image${num}`;
                    const imageFile = productForm[fieldName];
                    const existingImg = productForm.existingImages[idx];
                    const isKeeping = existingImg && productForm.imagesToKeep.includes(existingImg);
                    return (
                      <div key={num} className="p-3 bg-white border rounded-lg">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Image {num}</label>
                        <div className="flex gap-3 items-end">
                          <div className="flex-1">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                // if user chooses a new file, consider the existing image as removed from kept list
                                if (file && existingImg) {
                                  setProductForm({
                                    ...productForm,
                                    [fieldName]: file,
                                    imagesToKeep: productForm.imagesToKeep.filter(i => i !== existingImg)
                                  });
                                } else {
                                  setProductForm({ ...productForm, [fieldName]: file });
                                }
                              }}
                              className="w-full px-3 py-2 border rounded text-sm"
                            />
                          </div>
                          {/* preview of newly chosen file */}
                          {imageFile && (
                            <div className="flex items-center gap-2">
                              <img
                                src={URL.createObjectURL(imageFile)}
                                alt={`preview ${num}`}
                                className="w-16 h-16 object-cover rounded border"
                              />
                              <button
                                type="button"
                                onClick={() => setProductForm({ ...productForm, [fieldName]: null })}
                                className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                          {/* show existing image if not replaced and still marked to keep */}
                          {!imageFile && existingImg && isKeeping && (
                            <div className="flex items-center gap-2">
                              <img
                                src={existingImg + (editingProduct?.updatedAt ? `?v=${new Date(editingProduct.updatedAt).getTime()}` : '')}
                                alt={`existing ${num}`}
                                className="w-16 h-16 object-cover rounded border-2 border-blue-500"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setProductForm({
                                    ...productForm,
                                    imagesToKeep: productForm.imagesToKeep.filter(i => i !== existingImg)
                                  });
                                }}
                                className="bg-yellow-500 text-white px-2 py-1 rounded text-xs hover:bg-yellow-600"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <p className="text-xs text-gray-600 mt-2">Upload or replace individual images (PNG, JPG, GIF - max 5MB each). Any existing images not removed will be retained with the new uploads.</p>

                  <input
                    type="number"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    placeholder="Stock Quantity"
                    className="px-3 py-2 border rounded"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                  >
                    {editingProduct ? 'Update Product' : 'Add Product'}
                  </button>
                  {editingProduct && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(null);
                        setProductForm({
                          name: '',
                          description: '',
                          price: '',
                          category: '',
                          image: '',
                          stock: '',
                          image1: null,
                          image2: null,
                          image3: null,
                          image4: null,
                          image5: null,
                          files: [],
                          existingImages: [],
                          imagesToKeep: []
                        });
                      }}
                      className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {/* Products List */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-200">
                    <tr>
                      <th className="p-2 text-left">Image</th>
                      <th className="p-2 text-left">Name</th>
                      <th className="p-2 text-left">Category</th>
                      <th className="p-2 text-left">Price</th>
                      <th className="p-2 text-left">Stock</th>
                      <th className="p-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id} className="border-b hover:bg-gray-50">
                        <td className="p-2">
                          {(product.images && product.images.length > 0) || product.image ? (
                            <div className="flex items-center gap-2 flex-wrap">
                              {(product.images || [product.image]).map((img, idx) => (
                                <div key={idx} className="relative">
                                  <img
                                    src={
                                      img +
                                      (product.updatedAt ? `?v=${new Date(product.updatedAt).getTime()}` : '')
                                    }
                                    alt={`${product.name} ${idx + 1}`}
                                    className="w-12 h-12 object-cover rounded"
                                    title={`Image ${idx + 1}`}
                                  />
                                  <span className="absolute bottom-0 right-0 bg-black bg-opacity-70 text-white text-xs px-1 rounded-tl">{idx + 1}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-gray-500">No images</span>
                          )}
                        </td>
                        <td className="p-2">{product.name}</td>
                        <td className="p-2">{product.category}</td>
                        <td className="p-2">₹{product.price}</td>
                        <td className="p-2">{product.stock}</td>
                        <td className="p-2 space-x-2">
                          <button
                            onClick={() => {
                              setEditingProduct(product);
                              const existingImages = product.images && product.images.length > 0 ? product.images : [];
                              setProductForm({
                                name: product.name || '',
                                description: product.description || '',
                                price: product.price || '',
                                category: product.category || '',
                                image: product.image || (existingImages && existingImages[0]) || '',
                                stock: product.stock || '',
                                image1: null,
                                image2: null,
                                image3: null,
                                image4: null,
                                image5: null,
                                files: [],
                                existingImages: existingImages,
                                imagesToKeep: [...existingImages] // keep all by default
                              });
                            }}
                            className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product.id)}
                            className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* Categories Tab */}
          {activeTab === 'categories' && (
            <motion.div
              key="categories"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold mb-6">Manage Categories</h2>

              <form onSubmit={handleAddCategory} className="mb-8 p-4 bg-gray-50 rounded-lg border">
                <h3 className="text-xl font-bold mb-4">Add New Category</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <input
                    type="text"
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    placeholder="Category Name"
                    className="px-3 py-2 border rounded"
                    required
                  />
                  <input
                    type="text"
                    value={categoryForm.icon}
                    onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                    placeholder="Icon Emoji"
                    className="px-3 py-2 border rounded"
                  />
                  <input
                    type="text"
                    value={categoryForm.image}
                    onChange={(e) => setCategoryForm({ ...categoryForm, image: e.target.value })}
                    placeholder="Image URL"
                    className="px-3 py-2 border rounded"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setCategoryForm({ ...categoryForm, file: e.target.files[0] })}
                    className="px-3 py-2 border rounded"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                >
                  Add Category
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((category) => (
                  <motion.div
                    key={category.id}
                    className="p-4 bg-gray-50 rounded-lg border"
                    whileHover={{ scale: 1.02 }}
                  >
                    <p className="text-3xl mb-2">{category.icon}</p>
                    <h3 className="font-bold text-lg mb-2">{category.name}</h3>
                    <button
                      onClick={() => handleDeleteCategory(category.id)}
                      className="w-full bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <motion.div
              key="orders"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold mb-6">Manage Orders</h2>
              {editingOrder && (
                <form onSubmit={handleUpdateOrder} className="mb-6 p-4 bg-gray-50 rounded-lg border">
                  <h3 className="text-xl font-bold mb-6">Edit Order #{editingOrder.orderNumber}</h3>
                  
                  {/* Order Basic Details */}
                  <div className="mb-6">
                    <h4 className="font-bold text-lg mb-3 text-gray-700">Order Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Order Number</label>
                        <input
                          type="text"
                          value={editingOrder.orderNumber}
                          disabled
                          className="w-full px-3 py-2 border rounded bg-gray-200 text-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Order Status</label>
                        <select
                          value={editingOrder.status}
                          onChange={(e) => setEditingOrder({ ...editingOrder, status: e.target.value })}
                          className="w-full px-3 py-2 border rounded"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Order Date</label>
                        <input
                          type="text"
                          value={new Date(editingOrder.createdAt).toLocaleString()}
                          disabled
                          className="w-full px-3 py-2 border rounded bg-gray-200 text-gray-600"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Customer Details */}
                  <div className="mb-6">
                    <h4 className="font-bold text-lg mb-3 text-gray-700">Customer Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
                        <input
                          type="text"
                          value={orderForm.customerName}
                          onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                          placeholder="Enter customer name"
                          className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
                        <input
                          type="text"
                          value={orderForm.mobileNumber}
                          onChange={(e) => setOrderForm({ ...orderForm, mobileNumber: e.target.value })}
                          placeholder="Enter mobile number"
                          className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address</label>
                        <textarea
                          value={orderForm.address}
                          onChange={(e) => setOrderForm({ ...orderForm, address: e.target.value })}
                          placeholder="Enter delivery address"
                          className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
                          rows={2}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Items Section */}
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-bold text-lg text-gray-700">Order Items</h4>
                      <button
                        type="button"
                        onClick={handleAddItem}
                        className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                      >
                        + Add Item
                      </button>
                    </div>
                    
                    {orderForm.items.length === 0 ? (
                      <p className="text-gray-500 text-sm">No items added yet</p>
                    ) : (
                      <div className="space-y-3">
                        {orderForm.items.map((item, idx) => (
                          <div key={item.id} className="p-3 bg-white border rounded-lg grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">Item Name</label>
                              <input
                                type="text"
                                value={item.name}
                                onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                                placeholder="Product name"
                                className="w-full px-2 py-2 border rounded text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">Price (₹)</label>
                              <input
                                type="number"
                                value={item.price}
                                onChange={(e) => handleUpdateItem(item.id, 'price', e.target.value)}
                                placeholder="0.00"
                                step="0.01"
                                className="w-full px-2 py-2 border rounded text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-600 mb-1">Quantity</label>
                              <input
                                type="number"
                                value={item.quantity}
                                onChange={(e) => handleUpdateItem(item.id, 'quantity', e.target.value)}
                                placeholder="1"
                                min="1"
                                className="w-full px-2 py-2 border rounded text-sm"
                              />
                            </div>
                            <div className="flex gap-2">
                              <div className="flex-1">
                                <label className="block text-xs font-medium text-gray-600 mb-1">Subtotal (₹)</label>
                                <input
                                  type="text"
                                  value={(item.price * item.quantity).toFixed(2)}
                                  disabled
                                  className="w-full px-2 py-2 border rounded bg-gray-100 text-sm"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(item.id)}
                                className="bg-red-500 text-white px-3 py-2 rounded text-sm hover:bg-red-600 h-fit"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Total Amount */}
                  <div className="mb-6">
                    <h4 className="font-bold text-lg mb-3 text-gray-700">Order Summary</h4>
                    <div className="p-3 bg-white border-2 border-blue-500 rounded-lg">
                      <div className="text-right">
                        <span className="text-lg font-bold">Total Amount: ₹</span>
                        <input
                          type="number"
                          value={orderForm.totalAmount}
                          onChange={(e) => setOrderForm({ ...orderForm, totalAmount: e.target.value })}
                          className="ml-2 px-3 py-2 border rounded text-lg font-bold w-auto inline-block"
                          step="0.01"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 mt-6">
                    <button
                      type="submit"
                      className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 font-bold"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="bg-gray-400 text-white px-6 py-2 rounded hover:bg-gray-500 font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-200">
                    <tr>
                      <th className="p-2 text-left">Order #</th>
                      <th className="p-2 text-left">Customer</th>
                      <th className="p-2 text-left">Total</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Payment</th>
                      <th className="p-2 text-left">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordersList.map((order) => (
                      <tr key={order.id} className="border-b hover:bg-gray-50">
                        <td className="p-2">{order.orderNumber}</td>
                        <td className="p-2">{order.customerName}</td>
                        <td className="p-2">₹{order.totalAmount}</td>
                        <td className="p-2">{order.status}</td>
                        <td className="p-2">
                          {order.paymentScreenshot ? (
                            (() => {
                              const base =
                                order.paymentScreenshot.startsWith('http')
                                  ? ''
                                  : IMAGE_BASE;
                              return (
                                <a
                                  href={base + order.paymentScreenshot}
                                  download
                                  className="text-blue-600 hover:underline"
                                >
                                  Screenshot
                                </a>
                              );
                            })()
                          ) : (
                            <span className="text-gray-500">—</span>
                          )}
                        </td>
                        <td className="p-2 space-x-2">
                          <button
                            onClick={() => handleEditOrder(order)}
                            className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              const allowed = ['pending','confirmed','shipped','delivered','cancelled'];
                              const newStatus = prompt('Enter new status (pending, confirmed, shipped, delivered, cancelled)', order.status);
                              if (newStatus && allowed.includes(newStatus)) {
                                api.put(`/admin/orders/${order.id}`, { status: newStatus })
                                  .then(loadOrders);
                              } else if (newStatus) {
                                alert('Invalid status entered');
                              }
                            }}
                            className="bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600"
                          >
                            Change Status
                          </button>
                          {order.paymentScreenshot && (
                            <button
                              onClick={() => handleClearPayment(order.id)}
                              className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
                            >
                              Remove Payment
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            className="bg-red-700 text-white px-3 py-1 rounded text-sm hover:bg-red-800 font-bold"
                          >
                            Delete Order
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* Theme Tab */}
          {activeTab === 'theme' && (
            <motion.div
              key="theme"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold mb-6">Customize Theme</h2>

              <form onSubmit={handleUpdateTheme} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-2">Store Name</label>
                  <input
                    type="text"
                    value={themeForm.storeName || ''}
                    onChange={(e) => setThemeForm({ ...themeForm, storeName: e.target.value })}
                    placeholder="Store Name"
                    className="w-full px-4 py-2 border rounded"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Watermark Text</label>
                  <input
                    type="text"
                    value={themeForm.watermarkText || ''}
                    onChange={(e) => setThemeForm({ ...themeForm, watermarkText: e.target.value })}
                    placeholder="Watermark Text"
                    className="w-full px-4 py-2 border rounded"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Contact Email</label>
                  <input
                    type="email"
                    value={themeForm.contact?.email || ''}
                    onChange={(e) => setThemeForm({
                      ...themeForm,
                      contact: { ...themeForm.contact, email: e.target.value }
                    })}
                    placeholder="email@example.com"
                    className="w-full px-4 py-2 border rounded"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Contact Phone</label>
                  <input
                    type="text"
                    value={themeForm.contact?.phone || ''}
                    onChange={(e) => setThemeForm({
                      ...themeForm,
                      contact: { ...themeForm.contact, phone: e.target.value }
                    })}
                    placeholder="+1 800-123-456"
                    className="w-full px-4 py-2 border rounded"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Contact Address</label>
                  <textarea
                    value={themeForm.contact?.address || ''}
                    onChange={(e) => setThemeForm({
                      ...themeForm,
                      contact: { ...themeForm.contact, address: e.target.value }
                    })}
                    className="w-full px-4 py-2 border rounded"
                    rows={2}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Background Color</label>
                  <input
                    type="color"
                    value={themeForm.backgroundColor || '#ffffff'}
                    onChange={(e) => setThemeForm({ ...themeForm, backgroundColor: e.target.value })}
                    className="w-16 h-10 border rounded"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Primary Color</label>
                  <input
                    type="color"
                    value={themeForm.colors?.primary || '#000000'}
                    onChange={(e) => setThemeForm({
                      ...themeForm,
                      colors: { ...themeForm.colors, primary: e.target.value }
                    })}
                    className="w-16 h-10 border rounded"
                  />
                </div>

                <button
                  type="submit"
                  className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 font-bold"
                >
                  Update Theme
                </button>
              </form>
            </motion.div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold mb-6">Admin Settings</h2>
              <div className="mb-6">
                <h3 className="font-bold mb-2">Existing Users</h3>
                <ul className="list-disc ml-6">
                  {settings.users.map(u => <li key={u.username}>{u.username}</li>)}
                </ul>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const uname = e.target.username.value;
                  const pwd = e.target.password.value;
                  if (uname && pwd) {
                    updateAdminSettings({ newUser: { username: uname, password: pwd } })
                      .then(loadSettings);
                    e.target.reset();
                    alert('User added');
                  }
                }}
                className="mb-6"
              >
                <h3 className="font-bold mb-2">Add Admin User</h3>
                <div className="flex gap-2">
                  <input name="username" placeholder="username" className="px-3 py-2 border rounded" required />
                  <input name="password" type="password" placeholder="password" className="px-3 py-2 border rounded" required />
                  <button className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Add</button>
                </div>
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const uname = e.target.changeUser.value;
                  const pwd = e.target.changePass.value;
                  if (uname && pwd) {
                    updateAdminSettings({ username: uname, password: pwd }).then(loadSettings);
                    e.target.reset();
                    alert('Password changed');
                  }
                }}
                className="mb-6"
              >
                <h3 className="font-bold mb-2">Change Password</h3>
                <div className="flex gap-2">
                  <input name="changeUser" placeholder="username" className="px-3 py-2 border rounded" required />
                  <input name="changePass" type="password" placeholder="new password" className="px-3 py-2 border rounded" required />
                  <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Update</button>
                </div>
              </form>

            </motion.div>
          )}

          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold mb-2">UPI Payment Settings</h2>
              <p className="text-gray-500 text-sm mb-6">Configure each UPI app separately. Disable any app to hide it from the payment page.</p>

              {[
                { key: 'phonepe', label: 'PhonePe', icon: '📱', color: 'purple', placeholder: 'yourname@ybl' },
                { key: 'gpay',   label: 'Google Pay', icon: '🔵', color: 'blue',   placeholder: 'yourname@okicici' },
                { key: 'paytm',  label: 'Paytm',      icon: '💳', color: 'sky',    placeholder: 'yourname@paytm' },
                { key: 'bhim',   label: 'BHIM / Other', icon: '🏦', color: 'orange', placeholder: 'yourname@upi' },
              ].map(({ key, label, icon, placeholder }) => (
                <div key={key} className="mb-5 p-4 border rounded-xl bg-gray-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-base flex items-center gap-2">
                      <span className="text-xl">{icon}</span> {label}
                    </span>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <span className="text-sm text-gray-600">Enable</span>
                      <input
                        type="checkbox"
                        checked={upiForm[key]?.enabled ?? true}
                        onChange={(e) => setUpiForm((prev) => ({ ...prev, [key]: { ...prev[key], enabled: e.target.checked } }))}
                        className="w-4 h-4 accent-green-600"
                      />
                    </label>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      value={upiForm[key]?.id || ''}
                      onChange={(e) => setUpiForm((prev) => ({ ...prev, [key]: { ...prev[key], id: e.target.value } }))}
                      placeholder={placeholder}
                      disabled={!upiForm[key]?.enabled}
                      className="flex-1 px-3 py-2 border rounded text-sm disabled:bg-gray-200 disabled:text-gray-400"
                    />
                  </div>
                </div>
              ))}

              <button
                onClick={() => {
                  updateAdminSettings({ upi: upiForm }).then(() => {
                    loadSettings();
                    alert('UPI settings saved!');
                  });
                }}
                className="mt-2 bg-pink-600 text-white px-6 py-2 rounded-lg hover:bg-pink-700 font-semibold"
              >
                Save All UPI Settings
              </button>
            </motion.div>
          )}

          {/* Ads Tab */}
          {activeTab === 'ads' && (
            <motion.div
              key="ads"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white rounded-lg shadow-lg p-6"
            >
              <h2 className="text-2xl font-bold mb-6">Manage Advertisements</h2>

              <form onSubmit={handleAddAd} className="mb-8 p-4 bg-gray-50 rounded-lg border">
                <h3 className="text-xl font-bold mb-4">{editingAd ? 'Edit Banner' : 'Add Banner'}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <input
                    type="text"
                    value={adForm.title}
                    onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                    placeholder="Banner Title"
                    className="px-3 py-2 border rounded"
                    required
                  />
                  <input
                    type="text"
                    value={adForm.link}
                    onChange={(e) => setAdForm({ ...adForm, link: e.target.value })}
                    placeholder="Link (optional)"
                    className="px-3 py-2 border rounded"
                  />
                </div>

                {/* Image Upload */}
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2">Banner Image</label>
                  <div className="flex gap-3 items-end">
                    <div className="flex-1">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setAdForm({ ...adForm, adFile: file });
                        }}
                        className="w-full px-3 py-2 border rounded"
                      />
                      <p className="text-xs text-gray-600 mt-1">Or enter image URL below</p>
                    </div>
                  </div>
                </div>

                {/* Image URL */}
                <div className="mb-4">
                  <input
                    type="text"
                    value={adForm.image}
                    onChange={(e) => setAdForm({ ...adForm, image: e.target.value })}
                    placeholder="Image URL (if not uploading file)"
                    className="w-full px-3 py-2 border rounded"
                  />
                </div>

                {/* Image Preview */}
                {(adForm.adFile || (adForm.image && !adForm.adFile)) && (
                  <div className="mb-4 p-3 bg-white border rounded-lg">
                    <p className="text-sm font-medium mb-2">Preview:</p>
                    <img
                      src={adForm.adFile ? URL.createObjectURL(adForm.adFile) : adForm.image}
                      alt="preview"
                      className="w-32 h-20 object-cover rounded border"
                    />
                  </div>
                )}

                {/* Current Image when editing */}
                {editingAd && !adForm.adFile && adForm.image && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm font-medium mb-2 text-blue-700">Current Image:</p>
                    <div className="flex items-center gap-3">
                      <img
                        src={editingAd.image}
                        alt="current"
                        className="w-32 h-20 object-cover rounded border-2 border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setAdForm({ ...adForm, image: '' })}
                        className="bg-yellow-500 text-white px-2 py-1 rounded text-xs hover:bg-yellow-600"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 mt-1">Leave blank or choose a new file below to replace.</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 font-bold"
                  >
                    {editingAd ? 'Update Banner' : 'Add Banner'}
                  </button>
                  {editingAd && (
                    <button
                      type="button"
                      onClick={handleCancelEditAd}
                      className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {ads && ads.banners && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ads.banners.map((ad) => (
                    <motion.div
                      key={ad.id}
                      className="border rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow"
                      whileHover={{ scale: 1.02 }}
                    >
                      <img
                        src={ad.image}
                        alt={ad.title}
                        className="w-full h-40 object-cover cursor-pointer"
                      />
                      <div className="p-3">
                        <h3 className="font-bold mb-2">{ad.title}</h3>
                        {ad.link && ad.link !== '#' && (
                          <p className="text-xs text-gray-600 mb-2 truncate">{ad.link}</p>
                        )}
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditAd(ad)}
                            className="flex-1 bg-blue-500 text-white px-2 py-1 rounded text-sm hover:bg-blue-600 font-bold"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteAd(ad.id)}
                            className="flex-1 bg-red-500 text-white px-2 py-1 rounded text-sm hover:bg-red-600 font-bold"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AdminDashboard;
