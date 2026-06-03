import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';

const WhatsAppNumber = "917994464678";
const PharmacistWhatsApp = "919747013228";
const GoogleMapsUrl = "https://maps.app.goo.gl/gFNau3f2kFFWsngG6";

function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '' });
  const [isAdmin, setIsAdmin] = useState(false);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Admin Form State
  const [newProduct, setNewProduct] = useState({ name: '', price: '', desc: '', image: '' });

  // Fetch products from Firebase Firestore (with Instant Cache)
  const fetchProducts = async () => {
    // 1. Instantly load from cache to eliminate loading delay
    const cachedProducts = localStorage.getItem('dmc_products_cache');
    if (cachedProducts) {
      setProducts(JSON.parse(cachedProducts));
      setLoading(false);
    }

    try {
      // 2. Fetch fresh data silently in the background
      const querySnapshot = await getDocs(collection(db, "products"));
      const productsData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // 3. Update state and cache with the freshest data
      setProducts(productsData);
      localStorage.setItem('dmc_products_cache', JSON.stringify(productsData));
      setLoading(false);
    } catch (error) {
      console.error("Error fetching products: ", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    
    // Check if we are in admin mode based on URL hash
    if (window.location.hash === '#admin') {
      setIsAdmin(true);
    }

    // Listen for hash changes to toggle admin
    const handleHashChange = () => setIsAdmin(window.location.hash === '#admin');
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const message = `Hello, I would like to book an appointment.%0A%0AName: ${formData.name}%0A%0APhone: ${formData.phone}`;
    window.open(`https://wa.me/${WhatsAppNumber}?text=${message}`, '_blank');
  };

  const openWhatsApp = (msg) => {
    if (msg) {
      window.open(`https://wa.me/${WhatsAppNumber}?text=${msg}`, '_blank');
    } else {
      window.open(`https://wa.me/${WhatsAppNumber}`, '_blank');
    }
  };
  
  const openPharmacistWhatsApp = () => {
    const msg = "Hello, I need some guidance from the pharmacist regarding my medicines.";
    window.open(`https://wa.me/${PharmacistWhatsApp}?text=${msg}`, '_blank');
  };
  
  const orderProductWhatsApp = (productName, productPrice) => {
    const message = `Hello, I would like to order:%0A%0A🛍️ *${productName}* (${productPrice})`;
    window.open(`https://wa.me/${WhatsAppNumber}?text=${message}`, '_blank');
  };

  // Admin Actions (Firebase)
  const handleAddProduct = async (e) => {
    e.preventDefault();
    
    const productToAdd = { 
      name: newProduct.name,
      price: newProduct.price,
      desc: newProduct.desc,
      image: newProduct.image || `https://placehold.co/400x400/e8f7ea/3BB143?text=${newProduct.name.split(' ').join('%5Cn')}` 
    };
    
    try {
      // Add to Firebase
      const docRef = await addDoc(collection(db, "products"), productToAdd);
      
      // Update UI
      setProducts([...products, { id: docRef.id, ...productToAdd }]);
      
      // Reset form
      setNewProduct({ name: '', price: '', desc: '', image: '' });
      alert("Product added to live database successfully!");
    } catch (e) {
      console.error("Error adding document: ", e);
      alert("Error adding product! Did you enable Firestore Database in Test Mode?");
    }
  };

  const handleDeleteProduct = async (id) => {
    if(window.confirm("Are you sure you want to delete this product?")) {
      try {
        await deleteDoc(doc(db, "products", id));
        setProducts(products.filter(p => p.id !== id));
      } catch (e) {
        console.error("Error deleting document: ", e);
        alert("Error deleting product.");
      }
    }
  };

  // If in Admin Mode, show the Admin Dashboard
  if (isAdmin) {
    return (
      <div style={{ padding: '40px', maxWidth: '1000px', margin: '0 auto', background: 'white', minHeight: '100vh' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h1 style={{ color: 'var(--brand-dark)' }}>Admin Dashboard (Live Database)</h1>
          <button className="btn btn-outline" onClick={() => window.location.hash = ''}>Exit Admin</button>
        </div>
        
        <div style={{ background: '#e8f7ea', padding: '20px', borderRadius: '12px', marginBottom: '40px', color: 'var(--brand-green)' }}>
          <i className="fa-solid fa-circle-check" style={{ marginRight: '10px' }}></i>
          <strong>Success!</strong> Your website is now securely connected to Firebase Firestore. Products added here will instantly appear on your live website for all customers!
        </div>

        <div style={{ background: 'var(--bg-color)', padding: '30px', borderRadius: '16px', marginBottom: '40px' }}>
          <h2 style={{ marginBottom: '20px' }}>Add New Product</h2>
          <form onSubmit={handleAddProduct} style={{ display: 'grid', gap: '15px' }}>
            <input type="text" className="form-control" placeholder="Product Name (e.g. Garnier Face Wash)" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required />
            <input type="text" className="form-control" placeholder="Price (e.g. ₹199)" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} required />
            <input type="text" className="form-control" placeholder="Short Description" value={newProduct.desc} onChange={e => setNewProduct({...newProduct, desc: e.target.value})} required />
            <input type="url" className="form-control" placeholder="Image URL (Leave empty for auto-placeholder)" value={newProduct.image} onChange={e => setNewProduct({...newProduct, image: e.target.value})} />
            <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>+ Save to Database</button>
          </form>
        </div>

        <h2>Live Catalog ({products.length} Products)</h2>
        {loading ? <p>Loading products from database...</p> : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', marginTop: '20px' }}>
            {products.length === 0 ? <p>No products in database yet. Add one above!</p> : null}
            {products.map(p => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', background: 'var(--surface)', border: '1px solid #eee', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <img src={p.image} alt={p.name} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '8px' }} />
                  <div>
                    <h4 style={{ margin: 0 }}>{p.name}</h4>
                    <span style={{ color: 'var(--brand-green)', fontWeight: 'bold' }}>{p.price}</span>
                  </div>
                </div>
                <button onClick={() => handleDeleteProduct(p.id)} style={{ background: '#ff4444', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Normal Customer View Below
  return (
    <>
      {/* Background Animated Orbs */}
      <div className="bg-orb orb-1"></div>
      <div className="bg-orb orb-2"></div>
      <div className="bg-orb orb-3"></div>

      {/* Floating Header */}
      <div className="header-wrapper">
        <header className="header">
          <a href="#" className="logo-container">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', fontSize: '2rem', fontWeight: '900', lineHeight: 0.8 }}>
              <span style={{ color: 'var(--brand-green)' }}>D</span>
              <span style={{ color: 'var(--brand-copper)' }}>M</span>
              <span style={{ color: 'var(--brand-blue)' }}>C</span>
            </div>
            <div className="logo-text" style={{ marginLeft: '8px' }}>
              DAMMAM
              <span>Medical Centre</span>
            </div>
          </a>
          
          <nav className={`nav-links ${isMenuOpen ? 'active' : ''}`}>
            <a href="#home" onClick={() => setIsMenuOpen(false)}>Home</a>
            <a href="#services" onClick={() => setIsMenuOpen(false)}>Services</a>
            <a href="#shop" onClick={() => setIsMenuOpen(false)}>Shop Cosmetics</a>
            <a href="#consultation" onClick={() => setIsMenuOpen(false)}>Consultation</a>
            <a href="#contact" onClick={() => setIsMenuOpen(false)}>Contact Us</a>
          </nav>
          
          <div className="header-actions">
            <button className="btn btn-primary" style={{ padding: '10px 24px', fontSize: '0.9rem' }} onClick={() => openWhatsApp("Hello, I would like to order medicines. Here is my prescription/list:")}>
              Order Medicine
            </button>
            <button className="mobile-menu-btn" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              <i className={`fa-solid ${isMenuOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
            </button>
          </div>
        </header>
      </div>

      {/* Hero Section */}
      <section id="home" className="hero">
        <div className="container">
          <div className="hero-content">
            <div className="title-badge">
              <i className="fa-solid fa-heart-pulse"></i> WE CARE, YOU CURE
            </div>
            <h1 className="hero-title">Your Trusted Neighborhood Pharmacy</h1>
            <p className="hero-desc">Providing genuine medicines, premium cosmetics, expert pharmaceutical guidance, and fast local delivery directly to your doorstep in Puthanangadi.</p>
            <div className="hero-buttons">
              <button className="btn btn-primary" onClick={() => openWhatsApp("Hello, I would like to order medicines. Here is my prescription/list:")}>
                <i className="fa-brands fa-whatsapp" style={{ fontSize: '1.2rem' }}></i> Order on WhatsApp
              </button>
              <a href="tel:8129995677" className="btn btn-outline">
                <i className="fa-solid fa-phone"></i> Call Now
              </a>
            </div>
          </div>
          
          <div className="hero-visual">
            <div className="glass-card">
              <div className="hero-visual-icon">
                <i className="fa-solid fa-prescription-bottle-medical"></i>
              </div>
              <h3>100% Genuine</h3>
              <p style={{ color: 'var(--text-muted)' }}>Authentic medicines from trusted suppliers to ensure your health and safety.</p>
            </div>
            <div className="floating-badge fb-1">
              <div className="fb-icon" style={{ background: 'var(--brand-blue)' }}>
                <i className="fa-solid fa-truck-fast"></i>
              </div>
              Fast Delivery
            </div>
            <div className="floating-badge fb-2">
              <div className="fb-icon" style={{ background: 'var(--brand-copper)' }}>
                <i className="fa-solid fa-user-doctor"></i>
              </div>
              Expert Care
            </div>
          </div>
        </div>
      </section>

      {/* Services Bento Grid */}
      <section id="services" className="section">
        <div className="container">
          <h2 className="section-title">Everything you need,<br/>all in one place.</h2>
          <p className="section-subtitle">Comprehensive healthcare and pharmaceutical services designed to meet all your family's needs with modern convenience.</p>
          
          <div className="bento-grid">
            <div className="bento-item col-span-2 row-span-2 bento-primary" style={{ padding: '50px' }}>
              <div className="bento-icon"><i className="fa-solid fa-pills"></i></div>
              <h3 style={{ fontSize: '2.5rem' }}>Prescription & OTC Medicines</h3>
              <p style={{ fontSize: '1.2rem', marginTop: '10px' }}>Authentic medicines from trusted suppliers. Wide range of over-the-counter healthcare products for everyday ailments.</p>
              <i className="fa-solid fa-capsules bento-image" style={{ opacity: 0.1, color: 'white' }}></i>
            </div>
            
            <div className="bento-item">
              <div className="bento-icon icon-green"><i className="fa-solid fa-heart-pulse"></i></div>
              <h3>Health & Wellness</h3>
              <p>Vitamins, supplements, and wellness products for a healthy lifestyle.</p>
            </div>
            
            <div className="bento-item">
              <div className="bento-icon icon-blue"><i className="fa-solid fa-user-nurse"></i></div>
              <h3>Pharmacist Support</h3>
              <p>Professional assistance, dosage instructions, and medicine guidance.</p>
              <button className="btn" style={{ background: 'var(--brand-blue-light)', color: 'var(--brand-blue)', marginTop: 'auto', padding: '10px 20px', fontSize: '0.95rem' }} onClick={openPharmacistWhatsApp}>
                <i className="fa-brands fa-whatsapp"></i> Chat with Pharmacist
              </button>
            </div>
            
            <div className="bento-item col-span-2 bento-whatsapp">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%' }}>
                <div>
                  <div className="bento-icon" style={{ marginBottom: '16px' }}><i className="fa-brands fa-whatsapp"></i></div>
                  <h3>Easy WhatsApp Ordering</h3>
                  <p>Order medicines effortlessly through WhatsApp. Just send your list or prescription!</p>
                </div>
                <button className="btn" style={{ background: 'white', color: '#128C7E', whiteSpace: 'nowrap' }} onClick={() => openWhatsApp("Hello, I want to quickly order medicines via WhatsApp.")}>
                  Chat Now
                </button>
              </div>
              <i className="fa-brands fa-whatsapp bento-image" style={{ right: '10px', bottom: '-40px' }}></i>
            </div>
          </div>
        </div>
      </section>

      {/* E-Commerce Catalog (Live Database) */}
      <section id="shop" className="section" style={{ background: 'var(--surface-glass)', backdropFilter: 'blur(20px)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <h2 className="section-title" style={{ marginBottom: '10px' }}>Shop Premium Cosmetics</h2>
              <p className="section-subtitle" style={{ margin: 0 }}>Dermatologically tested skincare & beauty products.</p>
            </div>
            <div className="title-badge" style={{ marginBottom: 0, background: 'var(--brand-copper-light)', color: 'var(--brand-copper)' }}>
              <i className="fa-solid fa-star"></i> Top Rated Products
            </div>
          </div>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--brand-dark)', fontSize: '1.2rem', fontWeight: 'bold' }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '10px' }}></i> Loading live catalog...
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', background: 'var(--surface)', borderRadius: '16px' }}>
              <h3 style={{ color: 'var(--brand-dark)' }}>Catalog is currently empty.</h3>
              <p style={{ color: 'var(--text-muted)' }}>Admin: Please add products via the Admin Dashboard.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '30px' }}>
              {products.map(product => (
                <div key={product.id} className="bento-item" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ width: '100%', height: '240px', background: 'var(--brand-blue-light)', position: 'relative' }}>
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    />
                    <div style={{ position: 'absolute', top: '15px', right: '15px', background: 'white', padding: '6px 12px', borderRadius: '100px', fontSize: '0.8rem', fontWeight: '800', color: 'var(--brand-green)', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                      IN STOCK
                    </div>
                  </div>
                  
                  <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px', gap: '10px' }}>
                      <h3 style={{ fontSize: '1.2rem', margin: 0, lineHeight: '1.3' }}>{product.name}</h3>
                      <span style={{ fontSize: '1.4rem', fontWeight: '900', color: 'var(--brand-dark)' }}>{product.price}</span>
                    </div>
                    
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: '24px', flexGrow: 1 }}>
                      {product.desc}
                    </p>
                    
                    <button 
                      className="btn btn-outline" 
                      style={{ width: '100%', border: '2px solid var(--brand-dark)', background: 'transparent' }} 
                      onClick={(e) => {
                        e.currentTarget.style.background = 'var(--brand-dark)';
                        e.currentTarget.style.color = 'white';
                        orderProductWhatsApp(product.name, product.price);
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--brand-dark)';
                        e.currentTarget.style.color = 'white';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--brand-dark)';
                      }}
                    >
                      <i className="fa-brands fa-whatsapp"></i> Buy via WhatsApp
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Consultation Section */}
      <section id="consultation" className="section" style={{ background: 'var(--surface)' }}>
        <div className="container">
          <div className="bento-grid">
            <div className="bento-item col-span-2" style={{ background: 'var(--brand-green-light)', borderColor: 'transparent' }}>
              <div className="bento-icon" style={{ background: 'white', color: 'var(--brand-green)' }}>
                <i className="fa-solid fa-bone"></i>
              </div>
              <h3 style={{ color: 'var(--brand-green)', marginBottom: '5px' }}>Orthopedic Consultation</h3>
              <p style={{ color: 'var(--brand-green)', fontWeight: '700', fontSize: '1.3rem', marginBottom: '2px' }}>
                Dr. Hizam Naseef <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>(MBBS, MS)</span>
              </p>
              <p style={{ color: 'var(--text-main)', marginBottom: '15px' }}>Specialist in Orthopedics & Joint Care</p>
              
              <div style={{ display: 'flex', gap: '15px', marginTop: '10px', flexWrap: 'wrap' }}>
                <div style={{ background: 'white', padding: '12px 20px', borderRadius: '16px', fontWeight: '600' }}>
                  <i className="fa-regular fa-calendar-check" style={{ color: 'var(--brand-green)', marginRight: '8px' }}></i> Every Saturday
                </div>
                <div style={{ background: 'white', padding: '12px 20px', borderRadius: '16px', fontWeight: '600' }}>
                  <i className="fa-regular fa-clock" style={{ color: 'var(--brand-green)', marginRight: '8px' }}></i> 5:00 PM – 7:00 PM
                </div>
              </div>
              <button className="btn btn-primary" style={{ marginTop: '30px', alignSelf: 'flex-start' }} onClick={() => document.getElementById('contact').scrollIntoView({ behavior: 'smooth' })}>
                Book Appointment
              </button>
            </div>
            
            <div className="bento-item col-span-2" style={{ background: 'var(--brand-blue-light)', borderColor: 'transparent' }}>
              <div className="bento-icon" style={{ background: 'white', color: 'var(--brand-blue)' }}>
                <i className="fa-solid fa-motorcycle"></i>
              </div>
              <h3 style={{ color: 'var(--brand-blue)' }}>Fast Local Delivery</h3>
              <p style={{ color: '#007bb5', fontSize: '1.2rem', marginTop: '10px', marginBottom: '20px' }}>
                Same-day medicine delivery available right to your doorstep within a 1.5 KM radius.
              </p>
              <button className="btn" style={{ background: 'var(--brand-blue)', color: 'white', alignSelf: 'flex-start' }} onClick={() => openWhatsApp("Hello, I would like to order medicines for fast local delivery.")}>
                Order for Delivery
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="section">
        <div className="container">
          <h2 className="section-title">Loved by the community.</h2>
          <p className="section-subtitle">See what our customers in Puthanangadi have to say about our services.</p>
          
          <div className="reviews-grid">
            <div className="review-card">
              <div className="stars">★★★★★</div>
              <p className="review-text">"Very fast delivery and genuine medicines. The WhatsApp ordering is extremely convenient. Highly recommended!"</p>
              <div className="reviewer">
                <div className="avatar">S</div>
                <div className="rev-info">
                  <h4>Sajid M.</h4>
                  <span>Local Resident</span>
                </div>
              </div>
            </div>
            <div className="review-card">
              <div className="stars">★★★★★</div>
              <p className="review-text">"Great pharmacy with friendly staff. They always explain how to take medicines properly. The weekly doctor consultation is a big plus."</p>
              <div className="reviewer">
                <div className="avatar">F</div>
                <div className="rev-info">
                  <h4>Fathima K.</h4>
                  <span>Regular Customer</span>
                </div>
              </div>
            </div>
            <div className="review-card">
              <div className="stars">★★★★★</div>
              <p className="review-text">"The most modern and reliable pharmacy in the area. Finding everything I need is easy, and their customer care is top-notch."</p>
              <div className="reviewer">
                <div className="avatar">R</div>
                <div className="rev-info">
                  <h4>Rahul P.</h4>
                  <span>Verified Customer</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact & Map */}
      <section id="contact" className="section" style={{ paddingTop: '40px' }}>
        <div className="container">
          <div className="contact-bento">
            <div className="contact-info-card">
              <h2 style={{ fontSize: '2.5rem', marginBottom: '40px' }}>Get in Touch</h2>
              
              <div className="contact-item">
                <div className="icon" style={{ background: 'var(--brand-copper-light)', color: 'var(--brand-copper)' }}>
                  <i className="fa-solid fa-location-dot"></i>
                </div>
                <div>
                  <h4>Pharmacy Address</h4>
                  <p>DAMMAM MEDICAL CENTRE<br/>Puthanangadi, Valiyora, Kerala</p>
                </div>
              </div>
              
              <div className="contact-item">
                <div className="icon" style={{ background: 'var(--brand-blue-light)', color: 'var(--brand-blue)' }}>
                  <i className="fa-solid fa-phone"></i>
                </div>
                <div>
                  <h4>Phone Numbers</h4>
                  <p>8129995677 <br/> 9747013228</p>
                </div>
              </div>
              
              <div className="contact-item">
                <div className="icon" style={{ background: 'var(--brand-green-light)', color: 'var(--brand-green)' }}>
                  <i className="fa-solid fa-clock"></i>
                </div>
                <div>
                  <h4>Working Hours</h4>
                  <p>Daily: 8:00 AM – 9:30 PM</p>
                </div>
              </div>
            </div>
            
            <div className="contact-form-card">
              <h3 style={{ fontSize: '1.8rem', marginBottom: '30px' }}>Book Appointment</h3>
              <form onSubmit={handleFormSubmit}>
                <div className="form-group">
                  <input type="text" name="name" value={formData.name} onChange={handleInputChange} className="form-control" placeholder="Patient Name" required />
                </div>
                <div className="form-group">
                  <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} className="form-control" placeholder="Phone Number" required />
                </div>
                <button type="submit" className="btn btn-whatsapp" style={{ width: '100%', marginTop: '10px' }}>
                  <i className="fa-regular fa-calendar-check"></i> Book via WhatsApp
                </button>
              </form>
            </div>
          </div>
          
          <div className="map-wrapper" style={{ marginTop: '24px' }}>
            <iframe 
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3916.643031024584!2d75.9868705!3d11.0206148!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ba64c18c9462cbb%3A0x6b63fcc98ea6f2c4!2sDAMMAM%20MEDICAL%20CENTRE!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin" 
              allowFullScreen="" 
              loading="lazy" 
              referrerPolicy="no-referrer-when-downgrade">
            </iframe>
            <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '10px' }}>
              <a href={GoogleMapsUrl} target="_blank" rel="noreferrer" className="btn btn-primary" style={{ boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }}>
                <i className="fa-solid fa-directions"></i> Get Directions
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', fontSize: '2.5rem', fontWeight: '900', lineHeight: 0.8, marginBottom: '10px' }}>
                <span style={{ color: 'var(--brand-green)' }}>D</span>
                <span style={{ color: 'var(--brand-copper)' }}>M</span>
                <span style={{ color: 'var(--brand-blue)' }}>C</span>
              </div>
              <div className="logo-text">
                DAMMAM
                <span>Medical Centre</span>
              </div>
              <p className="footer-desc">Your trusted neighborhood pharmacy providing genuine medicines, expert pharmaceutical guidance, and fast local delivery. WE CARE, YOU CURE.</p>
            </div>
            
            <div>
              <h4>Quick Links</h4>
              <ul className="footer-links">
                <li><a href="#home">Home</a></li>
                <li><a href="#services">Our Services</a></li>
                <li><a href="#shop">Shop Cosmetics</a></li>
                <li><a href="#consultation">Doctor Consultation</a></li>
                <li><a href="#contact">Contact Us</a></li>
              </ul>
            </div>
            
            <div>
              <h4>Contact</h4>
              <ul className="footer-links">
                <li><a href={GoogleMapsUrl} target="_blank" rel="noreferrer">Puthanangadi, Valiyora</a></li>
                <li><a href="tel:8129995677">8129995677</a></li>
                <li><a href="tel:9747013228">9747013228</a></li>
                <li><a onClick={() => openWhatsApp("Hello Dammam Medical Centre, I have an inquiry.")} style={{ cursor: 'pointer' }}>WhatsApp: 7994464678</a></li>
              </ul>
            </div>
          </div>
          
          <div className="footer-bottom">
            <p>&copy; 2026 DAMMAM MEDICAL CENTRE. All Rights Reserved.</p>
            <p style={{ fontSize: '0.85rem', marginTop: '8px', color: 'var(--text-muted)' }}>
              Developed by <strong style={{ color: 'var(--brand-green)' }}>Sinan Sideeq</strong>
            </p>
          </div>
        </div>
      </footer>

      {/* Floating Action Buttons */}
      <div className="fab-container">
        <a href="tel:8129995677" className="fab fab-call" title="Call Now">
          <i className="fa-solid fa-phone"></i>
        </a>
        <button className="fab fab-whatsapp" onClick={() => openWhatsApp("Hello Dammam Medical Centre, I have an inquiry.")} title="Chat on WhatsApp">
          <i className="fa-brands fa-whatsapp"></i>
        </button>
      </div>
    </>
  );
}

export default App;
