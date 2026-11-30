// بيانات الدخول المحددة
const ADMIN_USER = "yoosf11";
const ADMIN_PASS = "yoosf@11";

// الأقسام والاختصارات المطلوبة
const CATEGORY_STRUCTURE = {
    "رجالي": ["بنطلون", "سويت شيرت", "جاكيت", "ترنج"],
    "حريمي": ["ترنجات", "سويت شيرتات", "بناطيل"],
    "أطفالي": ["ترنجات"],
    "اكسسوارات": ["كل الاكسسوارات"]
};

// الحالة الافتراضية للمتجر
let storeSettings = JSON.parse(localStorage.getItem('sharawy_settings')) || {
    storeName: "Al.sharawy store",
    heroSub: "أحدث صيحات الموضة والاستريت وير بأعلى خامة",
    whatsapp: "201000000000",
    facebook: "https://facebook.com",
    footerNote: "جميع الحقوق محفوظة لمتجر Al.sharawy store",
    bgImage: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=1400&q=80"
};

let bulkDiscount = JSON.parse(localStorage.getItem('sharawy_bulk_discount')) || {
    active: true,
    minQty: 3,
    type: "percent", // percent or fixed
    val: 10
};

let products = JSON.parse(localStorage.getItem('sharawy_products')) || [
    {
        id: 1,
        name: "سويت شيرت راوند بوكس فيت",
        mainCat: "رجالي",
        subCat: "سويت شيرت",
        cost: 250,
        price: 450,
        maxQty: 10,
        sizes: ["M", "L", "XL", "XXL"],
        discType: "percent",
        discVal: 10,
        image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80"
    },
    {
        id: 2,
        name: "بنطلون ميلتون وايد ليج",
        mainCat: "رجالي",
        subCat: "بنطلون",
        cost: 220,
        price: 400,
        maxQty: 8,
        sizes: ["30", "32", "34", "36"],
        discType: "none",
        discVal: 0,
        image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=600&q=80"
    }
];

let orders = JSON.parse(localStorage.getItem('sharawy_orders')) || [];
let cart = [];
let currentMainCat = "الكل";
let currentSubCat = "الكل";
let uploadedBase64Image = "";
let uploadedBgBase64 = "";

// تهيئة الصفحة عند التحميل
window.onload = () => {
    applyStoreSettings();
    renderSubCategories("الكل");
    renderProducts();
    updateAdminSubCats();
    loadDiscountSettingsToForm();
    loadSettingsToForm();
};

// تطبيق إعدادات الخلفية والتواصل
function applyStoreSettings() {
    document.getElementById('store-title').innerText = storeSettings.storeName;
    document.getElementById('hero-heading').innerText = storeSettings.storeName;
    document.getElementById('hero-subtitle').innerText = storeSettings.heroSub;
    document.getElementById('footer-note').innerText = storeSettings.footerNote;

    const waUrl = `https://wa.me/${storeSettings.whatsapp}`;
    document.getElementById('hero-whatsapp').href = waUrl;
    document.getElementById('footer-wa').href = waUrl;
    document.getElementById('footer-wa-text').innerText = storeSettings.whatsapp;

    document.getElementById('hero-facebook').href = storeSettings.facebook;
    document.getElementById('footer-fb').href = storeSettings.facebook;

    document.getElementById('hero-banner').style.backgroundImage = 
        `linear-gradient(rgba(17, 24, 39, 0.7), rgba(17, 24, 39, 0.85)), url('${storeSettings.bgImage}')`;
}

// التحكم في الأقسام والاختصارات
function selectMainCategory(cat, btn) {
    currentMainCat = cat;
    currentSubCat = "الكل";
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderSubCategories(cat);
    renderProducts();
}

function renderSubCategories(mainCat) {
    const bar = document.getElementById('sub-categories-bar');
    bar.innerHTML = "";

    if (mainCat === "الكل") return;

    // جمع الاختصارات الخاصة بالقسم + أي اختصارات إضافية مضافة في المنتجات
    let subs = [...(CATEGORY_STRUCTURE[mainCat] || [])];
    products.filter(p => p.mainCat === mainCat).forEach(p => {
        if (!subs.includes(p.subCat)) subs.push(p.subCat);
    });

    const allBtn = document.createElement('button');
    allBtn.className = "sub-tab-btn active";
    allBtn.innerText = "الكل";
    allBtn.onclick = () => selectSubCategory("الكل", allBtn);
    bar.appendChild(allBtn);

    subs.forEach(sub => {
        const btn = document.createElement('button');
        btn.className = "sub-tab-btn";
        btn.innerText = sub;
        btn.onclick = () => selectSubCategory(sub, btn);
        bar.appendChild(btn);
    });
}

function selectSubCategory(sub, btn) {
    currentSubCat = sub;
    document.querySelectorAll('.sub-tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderProducts();
}

// البحث الفوري
document.getElementById('search-input').addEventListener('input', () => {
    renderProducts();
});

// حساب السعر النهائي للمنتج بعد خصم القطعة
function getFinalProductPrice(prod) {
    if (prod.discType === "percent" && prod.discVal > 0) {
        return Math.round(prod.price - (prod.price * (prod.discVal / 100)));
    } else if (prod.discType === "fixed" && prod.discVal > 0) {
        return Math.max(0, prod.price - prod.discVal);
    }
    return prod.price;
}

// عرض المنتجات للعملاء
function renderProducts() {
    const grid = document.getElementById('products-grid');
    const searchTerm = document.getElementById('search-input').value.trim().toLowerCase();
    grid.innerHTML = "";

    const filtered = products.filter(p => {
        const matchMain = currentMainCat === "الكل" || p.mainCat === currentMainCat;
        const matchSub = currentSubCat === "الكل" || p.subCat === currentSubCat;
        const matchSearch = p.name.toLowerCase().includes(searchTerm) || p.subCat.toLowerCase().includes(searchTerm);
        return matchMain && matchSub && matchSearch;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; padding: 40px; color:#6b7280;">لا توجد منتجات مطابقة حالياً.</p>`;
        return;
    }

    filtered.forEach(prod => {
        const finalPrice = getFinalProductPrice(prod);
        const hasDiscount = finalPrice < prod.price;
        const discountLabel = prod.discType === "percent" ? `خصم ${prod.discVal}%` : `وفر ${prod.discVal} ج.م`;

        const card = document.createElement('div');
        card.className = "product-card";
        card.innerHTML = `
            ${hasDiscount ? `<span class="discount-tag">${discountLabel}</span>` : ''}
            <img src="${prod.image}" alt="${prod.name}" class="product-img">
            <div class="product-info">
                <span class="product-cat">${prod.mainCat} - ${prod.subCat}</span>
                <h3 class="product-title">${prod.name}</h3>
                <div class="price-box">
                    <span class="current-price">${finalPrice} ج.م</span>
                    ${hasDiscount ? `<span class="old-price">${prod.price} ج.م</span>` : ''}
                </div>
                <div class="size-selector">
                    <select id="size-${prod.id}">
                        ${prod.sizes.map(s => `<option value="${s.trim()}">المقاس: ${s.trim()}</option>`).join('')}
                    </select>
                </div>
                <button class="add-to-cart-btn" onclick="addToCart(${prod.id})">
                    <i class="fas fa-cart-plus"></i> أضف إلى الفاتورة
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// إدارة سلة المشتريات والفاتورة
function addToCart(prodId) {
    const prod = products.find(p => p.id === prodId);
    const size = document.getElementById(`size-${prodId}`).value;
    const existing = cart.find(item => item.prodId === prodId && item.size === size);

    if (existing) {
        if (existing.qty >= prod.maxQty) {
            alert(`الحد الأقصى المسموح به لهذا المنتج هو ${prod.maxQty} قطع.`);
            return;
        }
        existing.qty++;
    } else {
        cart.push({
            prodId: prod.id,
            name: prod.name,
            size: size,
            unitPrice: getFinalProductPrice(prod),
            unitCost: prod.cost,
            maxQty: prod.maxQty,
            qty: 1
        });
    }
    updateCartUI();
}

function updateCartUI() {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById('cart-count').innerText = count;

    const container = document.getElementById('cart-items');
    container.innerHTML = "";

    if (cart.length === 0) {
        container.innerHTML = `<p style="text-align:center; color:#6b7280; padding:20px;">عربة التسوق فارغة حالياً</p>`;
    }

    let subtotal = 0;
    cart.forEach((item, index) => {
        subtotal += item.unitPrice * item.qty;
        const div = document.createElement('div');
        div.className = "cart-item";
        div.innerHTML = `
            <div class="cart-item-info">
                <h4>${item.name} (${item.size})</h4>
                <span>${item.unitPrice} ج.م × ${item.qty} = ${item.unitPrice * item.qty} ج.م</span>
            </div>
            <div class="qty-controls">
                <button class="qty-btn" onclick="changeCartQty(${index}, -1)">-</button>
                <span>${item.qty}</span>
                <button class="qty-btn" onclick="changeCartQty(${index}, 1)">+</button>
            </div>
        `;
        container.appendChild(div);
    });

    // حساب خصم الكمية التلقائي
    let qtyDiscountAmount = 0;
    if (bulkDiscount.active && count >= bulkDiscount.minQty && subtotal > 0) {
        if (bulkDiscount.type === "percent") {
            qtyDiscountAmount = Math.round(subtotal * (bulkDiscount.val / 100));
        } else {
            qtyDiscountAmount = bulkDiscount.val;
        }
        document.getElementById('qty-discount-row').style.display = "flex";
        document.getElementById('cart-qty-discount').innerText = `-${qtyDiscountAmount} ج.م`;
    } else {
        document.getElementById('qty-discount-row').style.display = "none";
    }

    const finalTotal = Math.max(0, subtotal - qtyDiscountAmount);
    document.getElementById('cart-subtotal').innerText = `${subtotal} ج.م`;
    document.getElementById('cart-total').innerText = `${finalTotal} ج.م`;
}

function changeCartQty(index, delta) {
    const item = cart[index];
    if (delta > 0 && item.qty >= item.maxQty) {
        alert(`الحد الأقصى لهذا المنتج هو ${item.maxQty} قطع.`);
        return;
    }
    item.qty += delta;
    if (item.qty <= 0) {
        cart.splice(index, 1);
    }
    updateCartUI();
}

function toggleCart() {
    const modal = document.getElementById('cart-modal');
    modal.style.display = modal.style.display === "flex" ? "none" : "flex";
    updateCartUI();
}

// إرسال الطلب وحفظه في تقارير العملاء والأرباح
function submitOrder(e) {
    e.preventDefault();
    if (cart.length === 0) {
        alert("يرجى إضافة منتجات للفاتورة أولاً.");
        return;
    }

    const custName = document.getElementById('cust-name').value;
    const custPhone = document.getElementById('cust-phone').value;
    const custGov = document.getElementById('cust-gov').value;
    const custAddress = document.getElementById('cust-address').value;

    const totalText = document.getElementById('cart-total').innerText.replace(' ج.م', '');
    const finalTotal = Number(totalText);
    const totalCost = cart.reduce((sum, item) => sum + (item.unitCost * item.qty), 0);
    const profit = finalTotal - totalCost;

    const newOrder = {
        id: "ORD-" + Math.floor(1000 + Math.random() * 9000),
        date: new Date().toLocaleDateString('ar-EG'),
        customer: { name: custName, phone: custPhone, gov: custGov, address: custAddress },
        items: [...cart],
        total: finalTotal,
        profit: profit
    };

    orders.unshift(newOrder);
    localStorage.setItem('sharawy_orders', JSON.stringify(orders));

    // تجهيز رسالة واتساب بالفاتورة
    let msg = `*طلب جديد من متجر ${storeSettings.storeName}*\n`;
    msg += `رقم الفاتورة: ${newOrder.id}\n`;
    msg += `الاسم: ${custName}\nالموبايل: ${custPhone}\nالعنوان: ${custGov} - ${custAddress}\n------------------\n`;
    cart.forEach(i => {
        msg += `• ${i.name} (مقاس ${i.size}) × ${i.qty} = ${i.unitPrice * i.qty} ج.م\n`;
    });
    msg += `------------------\n*الإجمالي المطلوب: ${finalTotal} ج.م*`;

    const waLink = `https://wa.me/${storeSettings.whatsapp}?text=${encodeURIComponent(msg)}`;
    
    cart = [];
    updateCartUI();
    toggleCart();
    window.open(waLink, '_blank');
}

// ================= لوحة التحكم وتسجيل الدخول =================

function openAdminModal() {
    document.getElementById('login-modal').style.display = "flex";
}

function closeLoginModal() {
    document.getElementById('login-modal').style.display = "none";
    document.getElementById('login-error').innerText = "";
}

function handleLogin(e) {
    e.preventDefault();
    const u = document.getElementById('admin-user').value.trim();
    const p = document.getElementById('admin-pass').value.trim();

    if (u === ADMIN_USER && p === ADMIN_PASS) {
        closeLoginModal();
        document.getElementById('admin-panel').style.display = "block";
        refreshAdminDashboard();
    } else {
        document.getElementById('login-error').innerText = "اسم المستخدم أو كلمة المرور غير صحيحة!";
    }
}

function logoutAdmin() {
    document.getElementById('admin-panel').style.display = "none";
}

function switchAdminTab(tabId, btn) {
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.admin-nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`tab-${tabId}`).classList.add('active');
    btn.classList.add('active');
    refreshAdminDashboard();
}

function refreshAdminDashboard() {
    // تحديث الإحصائيات
    const totalRev = orders.reduce((s, o) => s + o.total, 0);
    const totalProf = orders.reduce((s, o) => s + o.profit, 0);

    document.getElementById('stat-revenue').innerText = `${totalRev} ج.م`;
    document.getElementById('stat-profit').innerText = `${totalProf} ج.م`;
    document.getElementById('stat-orders').innerText = orders.length;
    document.getElementById('stat-products').innerText = products.length;

    renderAdminProducts();
    renderAdminOrders();
}

// تحديث الاختصارات في لوحة الإدارة
function updateAdminSubCats() {
    const mainCat = document.getElementById('prod-main-cat').value;
    const subSelect = document.getElementById('prod-sub-cat');
    subSelect.innerHTML = "";

    const list = CATEGORY_STRUCTURE[mainCat] || [];
    list.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item;
        opt.innerText = item;
        subSelect.appendChild(opt);
    });

    // خيار لإضافة نوع مخصص للاكسسوارات أو غيرها
    const customOpt = document.createElement('option');
    customOpt.value = "custom";
    customOpt.innerText = "+ إضافة نوع جديد...";
    subSelect.appendChild(customOpt);

    subSelect.onchange = function() {
        if (this.value === "custom") {
            const newSub = prompt("اكتب اسم الاختصار الجديد (مثال: كاب، حزام، شنطة):");
            if (newSub && newSub.trim() !== "") {
                const opt = document.createElement('option');
                opt.value = newSub.trim();
                opt.innerText = newSub.trim();
                subSelect.insertBefore(opt, customOpt);
                subSelect.value = newSub.trim();
            } else {
                subSelect.selectedIndex = 0;
            }
        }
    };
}

// قراءة الصورة من الجهاز وتحويلها إلى Base64
function previewProductImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
        uploadedBase64Image = event.target.result;
        document.getElementById('image-preview').src = uploadedBase64Image;
        document.getElementById('image-preview-box').style.display = "block";
    };
    reader.readAsDataURL(file);
}

// إضافة أو تعديل منتج
function saveProduct(e) {
    e.preventDefault();
    const editId = document.getElementById('edit-product-id').value;
    const name = document.getElementById('prod-name').value;
    const mainCat = document.getElementById('prod-main-cat').value;
    const subCat = document.getElementById('prod-sub-cat').value;
    const cost = Number(document.getElementById('prod-cost').value);
    const price = Number(document.getElementById('prod-price').value);
    const maxQty = Number(document.getElementById('prod-max').value);
    const sizes = document.getElementById('prod-sizes').value.split(',');
    const discType = document.getElementById('prod-disc-type').value;
    const discVal = Number(document.getElementById('prod-disc-val').value);

    if (editId) {
        const index = products.findIndex(p => p.id == editId);
        if (index !== -1) {
            products[index] = {
                ...products[index],
                name, mainCat, subCat, cost, price, maxQty, sizes, discType, discVal,
                image: uploadedBase64Image || products[index].image
            };
        }
    } else {
        if (!uploadedBase64Image) {
            alert("يرجى اختيار صورة للمنتج من جهازك!");
            return;
        }
        products.unshift({
            id: Date.now(),
            name, mainCat, subCat, cost, price, maxQty, sizes, discType, discVal,
            image: uploadedBase64Image
        });
    }

    localStorage.setItem('sharawy_products', JSON.stringify(products));
    resetProductForm();
    renderProducts();
    renderSubCategories(currentMainCat);
    refreshAdminDashboard();
    alert("تم حفظ المنتج بنجاح!");
}

function editProduct(id) {
    const prod = products.find(p => p.id === id);
    if (!prod) return;

    document.getElementById('product-form-title').innerText = "تعديل المنتج";
    document.getElementById('edit-product-id').value = prod.id;
    document.getElementById('prod-name').value = prod.name;
    document.getElementById('prod-main-cat').value = prod.mainCat;
    updateAdminSubCats();
    document.getElementById('prod-sub-cat').value = prod.subCat;
    document.getElementById('prod-cost').value = prod.cost;
    document.getElementById('prod-price').value = prod.price;
    document.getElementById('prod-max').value = prod.maxQty;
    document.getElementById('prod-sizes').value = prod.sizes.join(', ');
    document.getElementById('prod-disc-type').value = prod.discType;
    document.getElementById('prod-disc-val').value = prod.discVal;

    uploadedBase64Image = prod.image;
    document.getElementById('image-preview').src = prod.image;
    document.getElementById('image-preview-box').style.display = "block";
    document.getElementById('cancel-edit-btn').style.display = "inline-block";
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteProduct(id) {
    if (confirm("هل أنت متأكد من حذف هذا المنتج نهائياً؟")) {
        products = products.filter(p => p.id !== id);
        localStorage.setItem('sharawy_products', JSON.stringify(products));
        renderProducts();
        refreshAdminDashboard();
    }
}

function resetProductForm() {
    document.getElementById('product-form').reset();
    document.getElementById('edit-product-id').value = "";
    document.getElementById('product-form-title').innerText = "إضافة منتج جديد";
    document.getElementById('image-preview-box').style.display = "none";
    document.getElementById('cancel-edit-btn').style.display = "none";
    uploadedBase64Image = "";
    updateAdminSubCats();
}

function renderAdminProducts() {
    const tbody = document.getElementById('admin-products-list');
    tbody.innerHTML = "";
    products.forEach(p => {
        const discText = p.discType === "none" ? "لا يوجد" : (p.discType === "percent" ? `${p.discVal}%` : `${p.discVal} ج.م`);
        tbody.innerHTML += `
            <tr>
                <td><img src="${p.image}"></td>
                <td>${p.name}</td>
                <td>${p.mainCat} / ${p.subCat}</td>
                <td>شراء: ${p.cost} | بيع: ${p.price}</td>
                <td>${discText}</td>
                <td>
                    <button class="btn-secondary" onclick="editProduct(${p.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn-danger" onclick="deleteProduct(${p.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
}

// حفظ الخصم التلقائي على الكمية
function loadDiscountSettingsToForm() {
    document.getElementById('bulk-active').value = bulkDiscount.active.toString();
    document.getElementById('bulk-min-qty').value = bulkDiscount.minQty;
    document.getElementById('bulk-type').value = bulkDiscount.type;
    document.getElementById('bulk-val').value = bulkDiscount.val;
}

function saveBulkDiscount(e) {
    e.preventDefault();
    bulkDiscount = {
        active: document.getElementById('bulk-active').value === "true",
        minQty: Number(document.getElementById('bulk-min-qty').value),
        type: document.getElementById('bulk-type').value,
        val: Number(document.getElementById('bulk-val').value)
    };
    localStorage.setItem('sharawy_bulk_discount', JSON.stringify(bulkDiscount));
    alert("تم حفظ إعدادات الخصم التلقائي بنجاح!");
}

// عرض العملاء والطلبات
function renderAdminOrders() {
    const tbody = document.getElementById('admin-orders-list');
    tbody.innerHTML = "";
    orders.forEach((o, index) => {
        const itemsSummary = o.items.map(i => `${i.name} (${i.size}) ×${i.qty}`).join('<br>');
        tbody.innerHTML += `
            <tr>
                <td><strong>${o.id}</strong><br><small>${o.date}</small></td>
                <td>${o.customer.name}<br><small>${o.customer.phone}</small></td>
                <td>${o.customer.gov}<br><small>${o.customer.address}</small></td>
                <td>${itemsSummary}</td>
                <td>الإجمالي: <strong>${o.total} ج.م</strong><br><span style="color:#10b981;">الربح: ${o.profit} ج.م</span></td>
                <td><button class="btn-danger" onclick="deleteOrder(${index})"><i class="fas fa-trash"></i></button></td>
            </tr>
        `;
    });
}

function deleteOrder(index) {
    if (confirm("حذف سجل هذا الطلب؟")) {
        orders.splice(index, 1);
        localStorage.setItem('sharawy_orders', JSON.stringify(orders));
        refreshAdminDashboard();
    }
}

// إعدادات الخلفية والتواصل
function loadSettingsToForm() {
    document.getElementById('set-store-name').value = storeSettings.storeName;
    document.getElementById('set-hero-sub').value = storeSettings.heroSub;
    document.getElementById('set-whatsapp').value = storeSettings.whatsapp;
    document.getElementById('set-facebook').value = storeSettings.facebook;
    document.getElementById('set-footer-note').value = storeSettings.footerNote;
}

function previewBgImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
        uploadedBgBase64 = event.target.result;
    };
    reader.readAsDataURL(file);
}

function saveStoreSettings(e) {
    e.preventDefault();
    storeSettings = {
        storeName: document.getElementById('set-store-name').value,
        heroSub: document.getElementById('set-hero-sub').value,
        whatsapp: document.getElementById('set-whatsapp').value,
        facebook: document.getElementById('set-facebook').value,
        footerNote: document.getElementById('set-footer-note').value,
        bgImage: uploadedBgBase64 || storeSettings.bgImage
    };
    localStorage.setItem('sharawy_settings', JSON.stringify(storeSettings));
    applyStoreSettings();
    alert("تم تحديث إعدادات الموقع والخلفية بنجاح!");
}