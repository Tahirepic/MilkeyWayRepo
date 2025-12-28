// Import Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Firebase Configuration,
const firebaseConfig = {
    apiKey: "AIzaSyDV9ibZxYEpQrda6uTrgkcaohTJ6ZOTvMc",
    authDomain: "milkbooking-e8582.firebaseapp.com",
    projectId: "milkbooking-e8582",
    storageBucket: "milkbooking-e8582.firebasestorage.app",
    messagingSenderId: "730753526506",
    appId: "1:730753526506:web:44fda90c672b60ed31c593",
    measurementId: "G-YDBR58JE1H"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---

    // Pages
    const pages = {
        home: document.getElementById('home-page'),
        orders: document.getElementById('orders-page'),
        contact: document.getElementById('contact-page'),
        booking: document.getElementById('booking-page')
    };

    // Navigation Links
    const navLinks = {
        home: document.getElementById('nav-home'),
        orders: document.getElementById('nav-orders'),
        contact: document.getElementById('nav-contact')
    };

    // Action Buttons
    const startOrderBtnHome = document.getElementById('start-btn-home');
    const backToHomeBtn = document.getElementById('back-to-home-from-booking');

    // Booking Section Elements
    const nextToDetailsBtn = document.getElementById('next-to-details');
    const backToQtyBtn = document.getElementById('back-to-qty');
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    const steps = document.querySelectorAll('.step');
    const qtyCards = document.querySelectorAll('.qty-card:not(.custom-trigger)');
    const customQtyBtn = document.getElementById('custom-qty-btn');
    const customInputGroup = document.getElementById('custom-input-group');
    const customInput = document.getElementById('custom-qty-input');
    const totalPriceDisplay = document.getElementById('total-price');
    const customPriceDisplay = document.getElementById('custom-price-display');
    const bookingForm = document.getElementById('booking-form');

    // Modals
    const successModal = document.getElementById('success-modal');
    const closeModalBtn = document.getElementById('close-modal');

    // Orders Elements
    const ordersFullList = document.getElementById('orders-full-list');

    // Summary Elements in Step 2
    const summaryQty = document.getElementById('summary-qty');
    const summaryPrice = document.getElementById('summary-price');
    const checkLocationBtn = document.getElementById('check-location-btn');
    const locationMsg = document.getElementById('location-msg');
    const addressInput = document.getElementById('address');

    // Constants
    const WORKPLACE = { lat: 14.455167, lng: 79.974522 };
    const MAX_RADIUS_KM = 8;
    const PRICE_HALF = 45;
    const PRICE_ONE = 85;

    // State
    let currentQty = 1;
    let currentPrice = PRICE_ONE;
    let isCustom = false;
    let isLocationVerified = false;

    // --- Navigation System ---

    function navigateTo(pageId) {
        // 1. Hide all pages
        Object.values(pages).forEach(page => {
            if (page) page.classList.add('hidden');
        });

        // 2. Show target page
        if (pages[pageId]) {
            pages[pageId].classList.remove('hidden');
        }

        // 3. Update Nav Links Class
        Object.values(navLinks).forEach(link => link.classList.remove('active'));
        if (navLinks[pageId]) {
            navLinks[pageId].classList.add('active');
        }

        // 4. Special actions
        if (pageId === 'orders') {
            loadOrders();
        }

        // Scroll to top
        window.scrollTo(0, 0);
    }

    // Event Listeners for Nav
    navLinks.home.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo('home');
    });

    navLinks.orders.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo('orders');
    });

    navLinks.contact.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo('contact');
    });

    // Flow Buttons
    if (startOrderBtnHome) {
        startOrderBtnHome.addEventListener('click', () => {
            navigateTo('booking');
        });
    }

    if (backToHomeBtn) {
        backToHomeBtn.addEventListener('click', () => {
            navigateTo('home');
        });
    }

    // --- Booking Logic ---

    nextToDetailsBtn.addEventListener('click', () => {
        if (isCustom && (!customInput.value || customInput.value < 1.5)) {
            activeShake(customInputGroup);
            return;
        }
        transitionStep(1, 2);
        updateSummary();
    });

    backToQtyBtn.addEventListener('click', () => {
        transitionStep(2, 1);
    });

    function transitionStep(current, next) {
        if (current === 1 && next === 2) {
            step1.classList.remove('active');
            step2.classList.add('active');
            steps[0].classList.remove('active');
            steps[0].innerHTML = '<i class="fa-solid fa-check"></i>';
            steps[1].classList.add('active');
        } else {
            step2.classList.remove('active');
            step1.classList.add('active');
            steps[1].classList.remove('active');
            steps[0].classList.add('active');
            steps[0].innerText = '1';
        }
    }

    function activeShake(element) {
        element.style.animation = 'shake 0.5s';
        setTimeout(() => element.style.animation = '', 500);
    }

    // Add shake keyframes dynamically if not present
    const styleSheet = document.createElement("style");
    styleSheet.innerText = `
        @keyframes shake {
            0% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            50% { transform: translateX(5px); }
            75% { transform: translateX(-5px); }
            100% { transform: translateX(0); }
        }
    `;
    document.head.appendChild(styleSheet);


    // --- Quantity & Pricing Logic (Same as before) ---
    qtyCards.forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.qty-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            customInputGroup.classList.add('hidden');
            isCustom = false;
            const val = parseFloat(card.dataset.value);
            currentQty = val;
            if (val === 0.5) currentPrice = PRICE_HALF;
            else if (val === 1) currentPrice = PRICE_ONE;
            animatePriceChange(currentPrice);
        });
    });

    customQtyBtn.addEventListener('click', () => {
        document.querySelectorAll('.qty-card').forEach(c => c.classList.remove('selected'));
        customQtyBtn.classList.add('selected');
        customInputGroup.classList.remove('hidden');
        customInput.focus();
        isCustom = true;
        if (customInput.value) {
            calculateCustomPrice(customInput.value);
        } else {
            totalPriceDisplay.innerText = '---';
        }
    });

    customInput.addEventListener('input', (e) => {
        let val = parseFloat(e.target.value);
        if (val && val > 0) {
            calculateCustomPrice(val);
        } else {
            totalPriceDisplay.innerText = '---';
        }
    });

    function calculateCustomPrice(qty) {
        currentQty = qty;
        currentPrice = Math.round(qty * PRICE_ONE);
        animatePriceChange(currentPrice);
        customPriceDisplay.innerText = `₹${currentPrice}`;
    }

    function animatePriceChange(newPrice) {
        const start = parseInt(totalPriceDisplay.innerText.replace('₹', '')) || 0;
        const end = newPrice;
        const duration = 500;
        const startTime = performance.now();
        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 4);
            const current = Math.floor(start + (end - start) * ease);
            totalPriceDisplay.innerText = `₹${current}`;
            if (progress < 1) requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }

    function updateSummary() {
        summaryQty.innerText = `${currentQty} Litre${currentQty > 1 ? 's' : ''}`;
        summaryPrice.innerText = `₹${currentPrice}`;
    }

    // --- Location Validation (Same as before) ---
    checkLocationBtn.addEventListener('click', async () => {
        const addressText = addressInput.value.trim();
        checkLocationBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking...';
        checkLocationBtn.disabled = true;
        locationMsg.innerText = '';
        locationMsg.className = 'msg-text';

        if (addressText.length > 3) {
            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressText)}`);
                const data = await response.json();
                if (data && data.length > 0) {
                    const place = data[0];
                    validateCoordinates(parseFloat(place.lat), parseFloat(place.lon));
                } else {
                    showMsg('Address not found. Please try a more specific address.', 'error');
                    resetBtn();
                }
            } catch (error) {
                console.error(error);
                showMsg('Error checking address. Please try again.', 'error');
                resetBtn();
            }
        } else if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => validateCoordinates(position.coords.latitude, position.coords.longitude),
                (error) => { showMsg('Please enter an address or allow location access.', 'error'); resetBtn(); }
            );
        } else {
            showMsg('Please enter a valid address.', 'error');
            resetBtn();
        }
    });

    function validateCoordinates(lat, lng) {
        const distance = calculateDistance(lat, lng, WORKPLACE.lat, WORKPLACE.lng);
        resetBtn();
        if (distance <= MAX_RADIUS_KM) {
            showMsg(`Success! Location is ${distance.toFixed(1)}km away. Delivery available.`, 'success');
            isLocationVerified = true;
        } else {
            showMsg(`Sorry, that location is ${distance.toFixed(1)}km away. We only deliver within 8km.`, 'error');
            isLocationVerified = false;
        }
    }

    function resetBtn() {
        checkLocationBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> Check Availability';
        checkLocationBtn.disabled = false;
    }

    function calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    function showMsg(text, type) {
        locationMsg.innerText = text;
        locationMsg.className = 'msg-text ' + (type === 'success' ? 'msg-success' : 'msg-error');
    }

    // --- Form Submission & Payment ---
    const paymentModal = document.getElementById('payment-modal');
    const closePaymentModalBtn = document.getElementById('close-payment-modal');
    const paymentOptions = document.querySelectorAll('.payment-option');
    let pendingOrderData = null;

    bookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!isLocationVerified) {
            showMsg('Please verify your delivery location first.', 'error');
            activeShake(checkLocationBtn.parentElement);
            return;
        }

        // Validate Form Inputs
        if (!bookingForm.checkValidity()) {
            bookingForm.reportValidity();
            return;
        }

        // Prepare Data
        pendingOrderData = {
            name: document.getElementById('name').value,
            mobile: document.getElementById('mobile').value,
            email: document.getElementById('email').value,
            address: document.getElementById('address').value,
            qty: `${currentQty} Litre${currentQty > 1 ? 's' : ''}`,
            price: `₹${currentPrice}`,
            orderNum: Math.floor(1000 + Math.random() * 9000),
            createdAt: new Date()
        };

        // Show Payment Modal
        paymentModal.classList.add('active');
    });

    closePaymentModalBtn.addEventListener('click', () => {
        paymentModal.classList.remove('active');
    });

    // Handle Payment Selection
    paymentOptions.forEach(option => {
        option.addEventListener('click', async () => {
            const method = option.dataset.method;

            // Show loading state on the clicked option
            const originalContent = option.innerHTML;
            option.innerHTML = '<div style="width:100%; text-align:center;"><i class="fa-solid fa-circle-notch fa-spin"></i> Processing...</div>';
            option.style.pointerEvents = 'none';

            // Simulate Payment Delay
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Set final status based on method
            // limit status to 'Confirmed' for now as per user request flow, but in real app COD might be 'Pending'
            const status = method === 'COD' ? 'Confirmed (COD)' : 'Confirmed (Paid)';

            await saveOrder(method, status);

            // Reset UI
            option.innerHTML = originalContent;
            option.style.pointerEvents = 'auto';
            paymentModal.classList.remove('active');
        });
    });

    async function saveOrder(paymentMethod, status) {
        try {
            await addDoc(collection(db, "orders"), {
                ...pendingOrderData,
                paymentMethod: paymentMethod,
                status: status
            });

            // Update success modal data
            document.getElementById('user-name-display').innerText = pendingOrderData.name.split(' ')[0];
            document.getElementById('order-id-display').innerText = pendingOrderData.orderNum;

            successModal.classList.add('active');

        } catch (e) {
            console.error("Error adding document: ", e);
            alert("Firebase Error: " + e.message);
        }
    }

    closeModalBtn.addEventListener('click', () => {
        successModal.classList.remove('active');
        transitionStep(2, 1);
        bookingForm.reset();
        locationMsg.innerText = '';
        isLocationVerified = false;

        // Navigate to Orders page
        navigateTo('orders');
    });

    // --- Orders Feature (Firebase Updated) ---
    async function loadOrders() {
        ordersFullList.innerHTML = '<div style="text-align:center; padding: 2rem;"><i class="fa-solid fa-circle-notch fa-spin"></i> Loading...</div>';

        try {
            const q = query(collection(db, "orders"), orderBy("createdAt", "desc"));
            const querySnapshot = await getDocs(q);

            ordersFullList.innerHTML = '';

            if (querySnapshot.empty) {
                ordersFullList.innerHTML = `
                    <div class="empty-state">
                        <i class="fa-solid fa-basket-shopping" style="font-size: 3rem; color: #dee2e6; margin-bottom: 1rem;"></i>
                        <p>No previous orders found.</p>
                        <button class="btn-primary" id="btn-empty-order">Order Fresh Milk</button>
                    </div>
                `;
                // Re-bind dynamic button
                const emptyBtn = document.getElementById('btn-empty-order');
                if (emptyBtn) {
                    emptyBtn.addEventListener('click', () => {
                        navigateTo('home');
                    });
                }
                return;
            }

            querySnapshot.forEach((doc) => {
                const order = doc.data();
                // Format Date
                let dateStr = 'Just now';
                if (order.createdAt && order.createdAt.toDate) {
                    dateStr = order.createdAt.toDate().toLocaleDateString();
                }

                const item = document.createElement('div');
                item.className = 'order-card-full';
                item.innerHTML = `
                    <div class="order-img-thumb">
                        <img src="milkeyway_bottle.png" alt="Milk Bottle">
                    </div>
                    <div class="order-info">
                        <div class="order-header-full">
                            <span class="order-id">#${order.orderNum}</span>
                            <span class="order-date">${dateStr}</span>
                        </div>
                        <h3 class="order-title">Fresh Organic Milk - ${order.qty}</h3>
                        <div class="order-details">
                            <span class="order-price">${order.price}</span>
                            <span class="order-status status-confirmed">${order.status}</span>
                        </div>
                    </div>
                    <div class="order-actions">
                        <button class="btn-reorder"><i class="fa-solid fa-rotate-right"></i> Reorder</button>
                    </div>
                `;

                const reorderBtn = item.querySelector('.btn-reorder');
                reorderBtn.addEventListener('click', () => {
                    navigateTo('booking');
                });

                ordersFullList.appendChild(item);
            });

        } catch (error) {
            console.error("Error loading orders:", error);
            ordersFullList.innerHTML = `<div class="msg-error" style="text-align:center">Error loading orders.</div>`;
        }
    }
});
