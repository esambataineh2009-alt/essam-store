const sb = window.supabase.createClient(
    STORE_CONFIG.SUPABASE_URL,
    STORE_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

let allProducts = [];
let allCategories = [];
let cart = {};
let availableLoyaltyPoints = 0;

// حفظ السلة واسترجاعها
try {
    cart = JSON.parse(localStorage.getItem('store_cart')) || {};
} catch (error) {
    cart = {};
}

function saveCart() {
    localStorage.setItem('store_cart', JSON.stringify(cart));
}

const money = n => Number(n || 0).toFixed(2);

function hasWholesalePrice(p) {
    return p.wholesale_price !== null &&
           p.wholesale_price !== undefined;
}




    function getActiveOffer(p) {
    const percent = Number(p.offer_discount_percent || 0);
    const start = p.offer_start_at ? Date.parse(p.offer_start_at) : NaN;
    const end = p.offer_end_at ? Date.parse(p.offer_end_at) : NaN;
    const now = Date.now();
    if (percent <= 0 || percent > 100 || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
    return now >= start && now < end ? { percent, end } : null;
}

function getProductDiscount(p) {
    const offer = getActiveOffer(p);
    return offer ? offer.percent : Number(p.discount_percent || 0);
}

// ترتيب العروض الأحدث أولاً حسب تاريخ بداية العرض، ثم رقم المنتج
function sortOffersNewestFirst(products) {
    return [...products].sort((a, b) => {
        const aStart = Date.parse(a.offer_start_at || '') || 0;
        const bStart = Date.parse(b.offer_start_at || '') || 0;
        if (aStart !== bStart) return bStart - aStart;
        return Number(b.id || 0) - Number(a.id || 0);
    });
}

function finalPrice(p) {
    const discount = getProductDiscount(p);

    const basePrice = hasWholesalePrice(p)
        ? Number(p.wholesale_price)
        : Number(p.price || 0);

    if (discount > 0) {
        return basePrice * (1 - discount / 100);
    }

    return basePrice;
}






// إظهار أعلى خصم مؤقت فعال في واجهة الصفحة الرئيسية
function updateHomeTemporaryOffer() {
    const box = document.getElementById('homeTemporaryOffer');
    const title = document.getElementById('homeTemporaryOfferTitle');
    const count = document.getElementById('homeTemporaryOfferCount');
    const productsHost = document.getElementById('homeTemporaryOfferProducts');
    if (!box || !title || !count || !productsHost) return;

    const activeOffers = allProducts
        .map(product => ({ product, offer: getActiveOffer(product) }))
        .filter(item => item.offer);

    if (!activeOffers.length) {
        box.hidden = true;
        productsHost.replaceChildren();
        return;
    }

    const highest = Math.max(...activeOffers.map(item => item.offer.percent));
    box.hidden = false;
    title.textContent = 'خصومات تصل إلى ' + highest + '%';
    count.textContent = 'على ' + activeOffers.length + ' منتج — الحق العرض قبل انتهائه!';
    productsHost.replaceChildren();

    activeOffers.slice(0, 4).forEach(({ product, offer }) => {
        const card = document.createElement('div');
        card.style.cssText = 'min-width:0;background:#fff;border:1px solid #ffcc28;border-radius:12px;padding:8px;color:#082b5c;overflow:hidden';

        const imageWrap = document.createElement('div');
        imageWrap.style.cssText = 'position:relative;width:100%';
        const img = document.createElement('img');
        img.src = product.image_url || '';
        img.alt = product.name || 'صنف عليه عرض';
        img.loading = 'lazy';
        img.style.cssText = 'display:block;width:100%;height:125px;object-fit:contain;background:#f7f9fc;border-radius:8px';
        img.onerror = () => {
            img.alt = 'الصورة غير متاحة';
            img.style.background = '#e8f1ff';
        };
        const badge = document.createElement('span');
        badge.textContent = '-' + offer.percent + '%';
        badge.style.cssText = 'position:absolute;top:5px;right:5px;background:#e11d48;color:#fff;border-radius:7px;padding:4px 7px;font-size:12px;font-weight:900';
        imageWrap.append(img, badge);

        const name = document.createElement('div');
        name.textContent = product.name || '';
        name.style.cssText = 'font-size:13px;font-weight:900;margin-top:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
        const price = document.createElement('div');
        price.textContent = money(finalPrice(product)) + ' د.أ';
        price.style.cssText = 'font-size:14px;font-weight:900;color:#16833b;margin-top:4px';

        const quantityLabel = document.createElement('label');
        quantityLabel.textContent = 'الكمية';
        quantityLabel.style.cssText = 'display:block;margin-top:8px;font-size:12px;font-weight:800';
        const quantityRow = document.createElement('div');
        quantityRow.className = 'temporary-offer-quantity';
        const quantityInput = document.createElement('input');
        quantityInput.type = 'number';
        quantityInput.min = '1';
        quantityInput.step = '1';
        quantityInput.value = '1';
        quantityInput.inputMode = 'numeric';
        quantityInput.setAttribute('aria-label', 'الكمية المطلوبة');
        const productKey = String(product.id);
        quantityInput.id = 'temporary-offer-qty-' + productKey;
        const decrease = document.createElement('button');
        decrease.type = 'button';
        decrease.textContent = '−';
        decrease.setAttribute('aria-label', 'تقليل الكمية');
        decrease.addEventListener('click', () => {
            quantityInput.value = String(Math.max(1, (parseInt(quantityInput.value, 10) || 1) - 1));
        });
        const increase = document.createElement('button');
        increase.type = 'button';
        increase.textContent = '+';
        increase.setAttribute('aria-label', 'زيادة الكمية');
        increase.addEventListener('click', () => {
            quantityInput.value = String(Math.max(1, parseInt(quantityInput.value, 10) || 1) + 1);
        });
        quantityRow.append(decrease, quantityInput, increase);

        const addButton = document.createElement('button');
        addButton.type = 'button';
        addButton.className = 'temporary-offer-add';
        addButton.textContent = 'أضف للسلة';
        addButton.addEventListener('click', () => {
            const qty = parseInt(quantityInput.value, 10);
            if (!Number.isInteger(qty) || qty < 1) {
                alert('أدخل كمية صحيحة لا تقل عن 1.');
                return;
            }
            addToCart(product.id, qty);
            quantityInput.value = '1';
        });

        card.append(imageWrap, name, price, quantityLabel, quantityRow, addButton);
        productsHost.appendChild(card);
    });
}

// تحميل المنتجات وأسعار الجملة
async function loadProducts() {
    const { data, error } = await sb
        .from('products')
        .select('id,name,price,description,image_url,category,discount_percent,offer_discount_percent,offer_start_at,offer_end_at,is_active')
        .eq('is_active', true)
        .order('name');

    const host = document.getElementById('products');

    if (error) {
        if (host) {
            host.innerHTML =
                '<p>تعذر تحميل المنتجات. تأكد من إعداد صلاحيات المنتجات (RLS) ثم حدّث الصفحة.</p>';
        }
        console.error('Products Error:', error);
        return;
    }

    allProducts = (data || []).map(product => ({
        ...product,
        wholesale_price: null
    }));







    const { data: { session } } = await sb.auth.getSession();
const user = session?.user;

if (user) {
    const { data: profile, error: profileError } = await sb
        .from('customer_profiles')
        .select('merchant_status')
        .eq('id', user.id)
        .maybeSingle();




    if (!profileError && profile?.merchant_status === 'approved') {
        const { data: wholesalePrices, error: wholesaleError } =
            await sb.rpc('get_approved_wholesale_prices');









        if (!wholesaleError && wholesalePrices) {
            const pricesMap = new Map(
                wholesalePrices.map(item => [
                    Number(item.product_id),
                    Number(item.wholesale_price)
                ])
            );

            allProducts = allProducts.map(product => ({
                ...product,
                wholesale_price: pricesMap.has(Number(product.id))
                    ? pricesMap.get(Number(product.id))
                    : null
            }));
        } else if (wholesaleError) {
            console.warn(
                'تعذر تحميل أسعار الجملة:',
                wholesaleError.message
            );
        }
    }
}




    renderProducts();
    renderHomeCategorySections();
    renderCart();
    updateHomeTemporaryOffer();
}


// تحميل التصنيفات
async function loadCategories() {
    const host = document.getElementById('categories');

    try {
        if (host) {
            host.innerHTML = '<p>جارٍ تحميل الأصناف...</p>';
        }

        const { data, error } = await sb
            .from('categories')
            .select('*')
            .order('name');

        if (error) throw error;

        allCategories = data || [];

        const sel = document.getElementById('category');

        if (sel) {
            sel.innerHTML =
                '<option value="">كل الأصناف</option>' +
                allCategories.map(c =>
                    `<option value="${esc(c.name)}">${esc(c.name)}</option>`
                ).join('');
        }

        renderCategories();
    renderHomeCategorySections();

    } catch (error) {
        console.error('Categories Error:', error);

        if (host) {
            host.innerHTML = `
                <p style="color:red">
                    تعذر تحميل الأصناف: ${esc(error.message)}
                </p>
            `;
        }
    }
}





// عرض التصنيفات
function renderCategories() {
    const host = document.getElementById('categories');
    if (!host) return;

    host.innerHTML = `
        <div class="category-card category-shortcut" onclick="scrollToCategorySection('__offers__')" style="cursor:pointer">
            <div class="category-icon-fallback">🔥</div>
            <h3>العروض</h3>
        </div>
    ` + (
        allCategories.length
            ? allCategories.map(c => `
                <div class="category-card category-shortcut"
                     onclick="scrollToCategorySection('${esc(c.name).replace(/'/g, '&#39;')}')">
                    ${c.image_url
                        ? `<img src="${esc(c.image_url)}" alt="${esc(c.name)}" loading="lazy" decoding="async">`
                        : '<div class="category-icon-fallback">📦</div>'}
                    <h3>${esc(c.name)}</h3>
                </div>
            `).join('')
            : '<p>لا توجد أصناف حالياً</p>'
    );

    renderHomeCategorySections();
}

function scrollToCategorySection(name) {
    const target = document.getElementById(name === '__offers__' ? 'home-offers-section' : 'home-category-' + name);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderHomeCategorySections() {
    const host = document.getElementById('categoryProductSections');
    if (!host) return;

    const query = (document.getElementById('search')?.value || '').trim().toLowerCase();
    const makeCards = products => products.map(p => {
        const discount = getProductDiscount(p);
        const price = finalPrice(p);
        const activeOffer = getActiveOffer(p);
        const productId = JSON.stringify(p.id);
        return `
            <article class="product home-category-product">
                ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : '<div class="home-product-placeholder">📦</div>'}
                <h3>${esc(p.name)}</h3>
                <p class="muted">${esc(p.description || p.category || '')}</p>
                <div class="price">
                    ${discount > 0 ? `<span class="home-old-price">${money(Number(p.price || 0))} د.أ</span><span class="home-discount">خصم ${discount}%</span>` : hasWholesalePrice(p) ? '<span class="home-wholesale">سعر الجملة</span>' : ''}
                    <strong>${money(price)} د.أ</strong>
                </div>
                ${activeOffer ? `<span class="offer-countdown home-category-offer-countdown" data-end="${new Date(activeOffer.end).toISOString()}" style="display:block;background:#082b5c;color:#fff;padding:6px 8px;border-radius:8px;margin:7px 0;font-size:12px;font-weight:900;text-align:center">ينتهي خلال: --:--:--</span>` : ''}
                <label class="home-quantity-label" for="home-qty-${esc(String(p.id))}">الكمية المطلوبة</label>
                <div class="home-quantity-control">
                    <button type="button" aria-label="تقليل الكمية" onclick="changeHomeProductQty(${productId}, -1, this)">−</button>
                    <input id="home-qty-${esc(String(p.id))}" type="number" min="1" step="1" value="1" inputmode="numeric" aria-label="الكمية المطلوبة">
                    <button type="button" aria-label="زيادة الكمية" onclick="changeHomeProductQty(${productId}, 1, this)">+</button>
                </div>
                <button type="button" onclick='addHomeProductToCart(${productId}, this)'>أضف للسلة</button>
            </article>
        `;
    }).join('');

    const sections = [];
    const offers = sortOffersNewestFirst(allProducts.filter(p => getProductDiscount(p) > 0 && (p.name + ' ' + (p.description || '')).toLowerCase().includes(query)));
    if (offers.length) {
        sections.push(`
            <section class="home-category-row" id="home-offers-section">
                <div class="home-category-heading"><h2>🔥 العروض والخصومات</h2><button type="button" onclick="selectOffers()">عرض الكل ←</button></div>
                <div class="home-category-products">${makeCards(offers)}</div>
            </section>
        `);
    }

    allCategories.forEach(c => {
        const products = allProducts.filter(p =>
            p.category === c.name &&
            (p.name + ' ' + (p.description || '')).toLowerCase().includes(query)
        );
        if (!products.length) return;
        const sectionId = 'home-category-' + c.name;
        sections.push(`
            <section class="home-category-row" id="${esc(sectionId)}">
                <div class="home-category-heading">
                    <h2>${esc(c.name)}</h2>
                    <button type="button" onclick="selectCategory('${esc(c.name).replace(/'/g, '&#39;')}')">عرض الكل ←</button>
                </div>
                <div class="home-category-products">${makeCards(products)}</div>
            </section>
        `);
    });

    host.innerHTML = sections.length ? sections.join('') : '<p class="home-category-empty">لا توجد منتجات ضمن التصنيفات حالياً.</p>';

    // ربط أزرار + و− مباشرة داخل بطاقات الصفحة الرئيسية بعد إعادة رسم المنتجات.
    if (!host.dataset.quantityControlsBound) {
        host.addEventListener('click', event => {
            const button = event.target.closest('button[data-home-qty-change]');
            if (!button || !host.contains(button)) return;
            event.preventDefault();
            event.stopPropagation();
            const id = button.getAttribute('data-home-qty-change');
            const delta = Number(button.getAttribute('data-delta'));
            const input = host.querySelector('#home-qty-' + CSS.escape(id));
            if (!input || !Number.isFinite(delta)) return;
            const current = Math.max(1, parseInt(input.value, 10) || 1);
            input.value = String(Math.max(1, current + delta));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        });
        host.dataset.quantityControlsBound = '1';
    }
}







// عرض العروض
function selectOffers() {
    document.getElementById('categoriesPage').hidden = true;
    document.getElementById('categoryProductsPage').hidden = false;
    document.getElementById('category').value = '';

    document.getElementById('selectedCategoryTitle').textContent =
        '🔥 العروض والخصومات';

    const q = document.getElementById('search').value.toLowerCase();

    const offers = sortOffersNewestFirst(allProducts.filter(p =>
        getProductDiscount(p) > 0 &&
        (p.name + ' ' + (p.description || '')).toLowerCase().includes(q)
    ));

    document.getElementById('products').innerHTML = offers.length
        ? offers.map(p => {
            const discount = getProductDiscount(p);
            const final = finalPrice(p);

            return `
                <article class="product">
                    ${p.image_url
                        ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`
                        : ''}





                <span style="background:#dc2626;color:white;padding:5px 10px;border-radius:8px">
    🔥 خصم ${discount}%
</span>
${getActiveOffer(p) ? `<span class="offer-countdown" data-end="${new Date(getActiveOffer(p).end).toISOString()}" style="display:inline-block;background:#082b5c;color:#fff;padding:5px 9px;border-radius:8px;margin:6px 0;font-weight:800">ينتهي خلال: --:--:--</span>` : ''}






                    

                    <h3>${esc(p.name)}</h3>
                    <p class="muted">${esc(p.description || p.category || '')}</p>

                    <div class="price">




      <span style="text-decoration:line-through;color:#888">
    ${money(p.price)} د.أ
</span>                 





                        <div style="color:#16a34a;font-size:22px;font-weight:bold">
                            ${money(final)} د.أ
                        </div>
                    </div>

                    <label class="quantity-label" for="qty-${p.id}">
                        الكمية المطلوبة
                    </label>

                    <div class="quantity-control">
                        <button type="button" onclick="changeProductQty(${p.id}, 1)">+</button>
                        <input class="quantity-input" id="qty-${p.id}" type="number" min="1" step="1" value="1">
                        <button type="button" onclick="changeProductQty(${p.id}, -1)">−</button>
                    </div>

                    <button onclick="addToCart(${p.id})">أضف للسلة 🛒</button>
                </article>
            `;
        }).join('')
        : '<p>لا توجد عروض حالياً.</p>';

    document.getElementById('categoryProductsPage').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

function selectCategory(name) {
    document.getElementById('category').value = name;
    document.getElementById('categoriesPage').hidden = true;
    document.getElementById('categoryProductsPage').hidden = false;
    document.getElementById('selectedCategoryTitle').textContent = name;

    const offersSection = document.getElementById('dailyOffersSection');
    if (offersSection) offersSection.hidden = true;

    renderProducts();

    document.getElementById('categoryProductsPage').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}







// العودة للتصنيفات
function backToCategories() {
    document.getElementById('category').value = '';
    document.getElementById('categoryProductsPage').hidden = true;
    document.getElementById('categoriesPage').hidden = false;

    renderCategories();
    renderProducts();

    document.getElementById('categoriesPage').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}


// حماية النصوص
function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}


// عرض المنتجات
function renderProducts() {
    const search = document.getElementById('search');
    const category = document.getElementById('category');
    const host = document.getElementById('products');

    if (!search || !category || !host) return;

    const q = search.value.toLowerCase();
    const cat = category.value;

    const list = allProducts.filter(p =>
        (p.name + ' ' + (p.description || '')).toLowerCase().includes(q)
        && (!cat || p.category === cat)
    );

    host.innerHTML = list.length
        ? list.map(p => {



         const discount = getProductDiscount(p);
const oldPrice = hasWholesalePrice(p)
    ? Number(p.wholesale_price)
    : Number(p.price || 0);




            const final = finalPrice(p);

            return `
                <article class="product">
                    ${p.image_url
                        ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`
                        : ''}

                    <h3>${esc(p.name)}</h3>
                    <p class="muted">${esc(p.description || p.category || '')}</p>





       <div class="price">
    ${discount > 0 ? `
        <span style="text-decoration:line-through;color:#888;font-size:14px">
            ${money(oldPrice)} د.أ
        </span>
        <span style="background:#dc2626;color:white;padding:4px 8px;border-radius:6px;font-size:13px;margin:5px">
            🔥 خصم ${discount}%
        </span>
        ${getActiveOffer(p) ? `<span class="offer-countdown" data-end="${new Date(getActiveOffer(p).end).toISOString()}" style="display:block;background:#082b5c;color:#fff;padding:5px 8px;border-radius:7px;font-size:12px;margin:6px 0;font-weight:800">ينتهي خلال: --:--:--</span>` : ''}
        <div style="color:#16a34a;font-size:22px;font-weight:bold">
            ${money(final)} د.أ
        </div>
    ` : hasWholesalePrice(p) ? `
        <span style="background:#16833b;color:white;padding:4px 8px;border-radius:6px;font-size:13px">
            🏪 سعر الجملة
        </span>
        <div style="color:#16a34a;font-size:22px;font-weight:bold">
            ${money(final)} د.أ
        </div>
    ` : `
        ${money(oldPrice)} د.أ
    `}
</div>             








                    <label class="quantity-label" for="qty-${p.id}">
                        الكمية المطلوبة
                    </label>

                    <div class="quantity-control">
                        <button type="button" onclick="changeProductQty(${p.id}, 1)">+</button>
                        <input class="quantity-input" id="qty-${p.id}" type="number" min="1" step="1" value="1">
                        <button type="button" onclick="changeProductQty(${p.id}, -1)">−</button>
                    </div>

                    <button onclick="addToCart(${p.id})">أضف للسلة</button>
                </article>
            `;
        }).join('')
        : '<p>لا توجد منتجات مطابقة.</p>';
}


// إضافة عرض للسلة
function addOfferToCart(id) {
    const input = document.getElementById('offer-qty-' + id);
    const qty = Number(input?.value);

    if (!Number.isInteger(qty) || qty < 1) {
        alert('أدخل كمية صحيحة لا تقل عن 1.');
        return;
    }

    cart[id] = (cart[id] || 0) + qty;

    renderCart();
    saveCart();

    if (input) input.value = '1';
    showToast('🔥 تمت إضافة العرض إلى السلة');
}


// رسالة تأكيد الإضافة
function showToast(message) {
    const oldToast = document.getElementById('storeToast');
    if (oldToast) oldToast.remove();

    const toast = document.createElement('div');
    toast.id = 'storeToast';
    toast.textContent = message;

    toast.style.cssText = `
        position: fixed;
        bottom: 90px;
        left: 50%;
        transform: translateX(-50%);
        background: #16763b;
        color: white;
        padding: 10px 16px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: bold;
        text-align: center;
        width: max-content;
        max-width: 90%;
        box-shadow: 0 4px 15px rgba(0,0,0,0.25);
        z-index: 99999;
        opacity: 1;
        transition: opacity 0.4s ease;
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
    }, 4600);

    setTimeout(() => {
        toast.remove();
    }, 5000);
}


// تغيير كمية المنتج
function changeProductQty(id, delta) {
    const input = document.getElementById('qty-' + id);
    if (!input) return;

    let qty = Number(input.value) || 1;
    qty += delta;

    if (qty < 1) qty = 1;

    input.value = qty;
}


// تغيير كمية العرض
function changeOfferQty(id, delta) {
    const input = document.getElementById('offer-qty-' + id);
    if (!input) return;

    let qty = Number(input.value) || 1;
    qty += delta;

    if (qty < 1) qty = 1;

    input.value = qty;
}


// تعديل كمية المنتج داخل بطاقة التصنيف في الصفحة الرئيسية
function changeHomeProductQty(id, delta, button) {
    // استخدم حقل الكمية داخل نفس بطاقة المنتج؛ قد يظهر المنتج نفسه في أكثر من قسم.
    const card = button?.closest('.home-category-product');
    const input = card?.querySelector('input[id^="home-qty-"]');
    if (!input) return;
    const current = Math.max(1, parseInt(input.value, 10) || 1);
    input.value = String(Math.max(1, current + Number(delta)));
}

// إضافة الكمية المختارة من نفس بطاقة المنتج إلى السلة
function addHomeProductToCart(id, button) {
    const card = button?.closest('.home-category-product');
    const input = card?.querySelector('input[id^="home-qty-"]');
    const qty = parseInt(input?.value, 10);
    if (!Number.isInteger(qty) || qty < 1) {
        alert('أدخل كمية صحيحة لا تقل عن 1.');
        return;
    }
    addToCart(id, qty);
    if (input) input.value = '1';
}

// إضافة منتج للسلة
function addToCart(id, quantityOverride) {
    const p = allProducts.find(x => x.id === id);
    if (!p) return;

    const input = document.getElementById('qty-' + id);
    const qty = quantityOverride === undefined ? Number(input?.value) : Number(quantityOverride);

    if (!Number.isInteger(qty) || qty < 1) {
        alert('أدخل كمية صحيحة لا تقل عن 1.');
        return;
    }

    cart[id] = (cart[id] || 0) + qty;

    saveCart();
    renderCart();

    if (input) input.value = '1';

    showToast('✅ تم إضافة السلعة إلى السلة بنجاح 🛒');
}


// تعديل كمية السلة
function changeQty(id, delta) {
    id = Number(id);

    if (!cart[id]) return;

    const newQty = Number(cart[id]) + Number(delta);

    if (newQty <= 0) {
        delete cart[id];
    } else {
        cart[id] = newQty;
    }

    renderCart();
    saveCart();
}


// عرض السلة
function renderCart() {
    const cartHost = document.getElementById('cart');
    const totalHost = document.getElementById('total');
    if (!cartHost || !totalHost) return;

    const entries = Object.entries(cart)
        .filter(([id, qty]) => Number(qty) > 0)
        .map(([id, qty]) => {
            const product = allProducts.find(item => item.id === Number(id));
            return product ? { id: Number(id), qty: Number(qty), product } : null;
        }).filter(Boolean);

    const count = entries.reduce((sum, item) => sum + item.qty, 0);
    const countHost = document.getElementById('cartItemsCount');
    if (countHost) countHost.textContent = String(count);

    if (!entries.length) {
        cartHost.innerHTML = '<div class="cart-empty-state"><span>🛒</span><strong>سلتك فارغة حالياً</strong><small>تصفح المنتجات وأضف ما تحتاجه إلى سلتك.</small></div>';
    } else {
        cartHost.innerHTML = entries.map(({ id, qty, product }) => {
            const discount = getProductDiscount(product);
            const unitBase = hasWholesalePrice(product) ? Number(product.wholesale_price || 0) : Number(product.price || 0);
            const unitFinal = finalPrice(product);
            const productImage = product.image_url
                ? '<img src="' + esc(product.image_url) + '" alt="' + esc(product.name) + '" loading="lazy" decoding="async">'
                : '<span class="cart-product-placeholder">📦</span>';
            return `
                <article class="cart-product-row">
                    <div class="cart-product-image">${productImage}</div>
                    <div class="cart-product-info">
                        <h3>${esc(product.name)}</h3>
                        <small>${esc(product.category || product.description || 'منتج كهربائي')}</small>
                        <div class="cart-product-prices">
                            ${discount > 0 ? '<del>' + money(unitBase) + ' د.أ</del><span class="cart-discount-tag">خصم ' + discount + '%</span>' : hasWholesalePrice(product) ? '<span class="cart-wholesale-tag">سعر الجملة</span>' : ''}
                            <strong>${money(unitFinal)} د.أ</strong>
                        </div>
                        <div class="cart-product-controls">
                            <div class="cart-quantity-control"><button type="button" aria-label="تقليل الكمية" onclick="changeQty(${id},-1)">−</button><b>${qty}</b><button type="button" aria-label="زيادة الكمية" onclick="changeQty(${id},1)">+</button></div>
                            <span class="cart-line-total">${money(unitFinal * qty)} د.أ</span>
                        </div>
                    </div>
                    <button type="button" class="cart-remove-button" aria-label="حذف المنتج" title="حذف المنتج" onclick="changeQty(${id},-${qty})">🗑</button>
                </article>`;
        }).join('');
    }

    const originalSubtotal = entries.reduce((sum, item) => {
        const base = hasWholesalePrice(item.product) ? Number(item.product.wholesale_price || 0) : Number(item.product.price || 0);
        return sum + base * item.qty;
    }, 0);
    const productsTotal = entries.reduce((sum, item) => sum + finalPrice(item.product) * item.qty, 0);
    const productDiscount = Math.max(0, originalSubtotal - productsTotal);

    const redeemInput = document.getElementById('redeemPointsInput');
    const redeemMessage = document.getElementById('redeemPointsMessage');
    const requestedPoints = Number(redeemInput?.value || 0);
    const validRedemption = Number.isInteger(requestedPoints) && requestedPoints >= 0 &&
        requestedPoints % 100 === 0 && requestedPoints <= availableLoyaltyPoints &&
        requestedPoints / 100 <= productsTotal;
    const redeemPoints = validRedemption ? requestedPoints : 0;
    const pointsDiscount = redeemPoints / 100;
    if (redeemMessage) redeemMessage.textContent = validRedemption || requestedPoints === 0 ? '' :
        'النقاط غير صالحة أو رصيدك غير كافٍ أو قيمة الخصم أكبر من الطلب.';

    const codeInput = document.getElementById('discountCodeInput');
    const codeText = codeInput?.value.trim() || '';
    const codeIsKnown = Boolean(codeText && codeInput?.dataset.validCode && codeText.toUpperCase() === codeInput.dataset.validCode);
    const codePercent = codeIsKnown ? Number(codeInput.dataset.discountPercent || 0) : 0;
    const eligibleForCode = codeIsKnown ? entries.reduce((sum, item) => sum + (getProductDiscount(item.product) === 0 ? finalPrice(item.product) * item.qty : 0), 0) : 0;
    const codeDiscount = Math.round(eligibleForCode * codePercent / 100 * 100) / 100;
    const finalTotal = Math.max(0, productsTotal - codeDiscount - pointsDiscount);

    const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = value; };
    setText('cartSubtotal', money(originalSubtotal) + ' د.أ');
    setText('cartProductDiscount', '-' + money(productDiscount) + ' د.أ');
    setText('cartCodeDiscount', '-' + money(codeDiscount) + ' د.أ');
    setText('cartPointsDiscount', '-' + money(pointsDiscount) + ' د.أ');
    totalHost.textContent = money(finalTotal);

    const codeRow = document.getElementById('cartCodeDiscountRow');
    const pointsRow = document.getElementById('cartPointsDiscountRow');
    if (codeRow) codeRow.hidden = codeDiscount <= 0;
    if (pointsRow) pointsRow.hidden = pointsDiscount <= 0;
    const pointsBalance = document.getElementById('cartPointsBalance');
    if (pointsBalance) pointsBalance.textContent = String(availableLoyaltyPoints || 0);
    const codeMessage = document.getElementById('discountCodeMessage');
    if (codeMessage && codeText && !codeIsKnown) codeMessage.textContent = 'هذا ليس كود الخصم الشخصي المسجل لحسابك. راجع الكود الظاهر في حسابي.';
    else if (codeMessage && codeIsKnown) codeMessage.textContent = codeDiscount > 0 ? 'خصم ' + codePercent + '% تقديرياً: ' + money(codeDiscount) + ' د.أ على المنتجات المؤهلة.' : 'لا توجد منتجات مؤهلة لهذا الخصم.';

    const badge = document.getElementById('floatingCartCount');
    if (badge) badge.textContent = String(count);
    const bottomBadge = document.getElementById('bottomCartCount');
    if (bottomBadge) bottomBadge.textContent = String(count);
}


// إنشاء صورة الفاتورة
async function downloadInvoice(orderId, customer, items, redeemPoints = 0, discountCode = '', discountPercent = 0) {
    if (!window.html2canvas) {
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    const subtotal = items.reduce((s, x) => s + Number(x.p.price || 0) * x.qty, 0);
    const total = items.reduce((s, x) => s + finalPrice(x.p) * x.qty, 0);
    const discount = subtotal - total;
    const codeApplied = Boolean(String(discountCode || '').trim());
    const eligibleForCode = codeApplied
        ? items.reduce((sum, x) => sum + (getProductDiscount(x.p) === 0 ? finalPrice(x.p) * x.qty : 0), 0)
        : 0;
    const codeDiscount = Math.round(eligibleForCode * Number(discountPercent || 0) / 100 * 100) / 100;
    const loyaltyDiscount = Number(redeemPoints || 0) / 100;
    const finalTotal = Math.max(0, total - codeDiscount - loyaltyDiscount);
    const invoiceUnitPrice = p => {
        const price = finalPrice(p);
        return codeApplied && getProductDiscount(p) === 0
            ? Math.round(price * (1 - Number(discountPercent || 0) / 100) * 100) / 100
            : price;
    };

    const invoice = document.createElement('div');
    invoice.dir = 'rtl';
    invoice.style.cssText = 'width:794px;height:1122px;padding:22px;background:#f5f9ff;color:#061f42;font-family:Cairo,Arial,sans-serif;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;';

    invoice.innerHTML = `
      <div style="height:125px;flex:none;background:#06294c;color:white;border-radius:18px 18px 0 0;border-bottom:7px solid #ffc928;padding:18px 25px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:14px"><span style="font-size:48px">🛒</span><div><h1 style="font-size:29px;margin:0;font-weight:900">توزيعات عصام البطاينه</h1><div style="font-size:17px;margin-top:5px">للأدوات الكهربائية والإنارة</div><div style="font-size:14px;color:#ffd12a;margin-top:4px">0781399164</div></div></div>
        <div style="background:#ffcc28;color:#06294c;border-radius:50px;padding:12px 24px;font-size:28px;font-weight:900">🧾 فاتورة</div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0 12px;font-size:16px">
        <div style="background:#e5edf7;border:1px solid #9eb2c9;border-radius:28px;padding:9px 18px">📅 التاريخ: ${new Date().toLocaleDateString('ar-JO')}</div>
        <div style="background:#06294c;color:white;border-radius:28px;padding:9px 20px;font-weight:800">رقم الطلب: ${esc(orderId)} 📄</div>
      </div>
      <div style="display:flex;gap:14px;margin-bottom:12px;flex:none">
        <div style="width:50%;border:1px solid #aebfd1;border-radius:14px;overflow:hidden;background:#fff">
          <div style="background:#e4edf6;padding:9px 14px;font-size:17px;font-weight:900">👤 بيانات الزبون</div>
          <div style="padding:12px 15px;line-height:1.8;font-size:15px"><b>الاسم:</b> ${esc(customer.customer_name)}<br><b>الهاتف:</b> ${esc(customer.phone)}<br><b>العنوان:</b> ${esc(customer.address || '—')}</div>
        </div>
        <div style="width:50%;border:1px solid #aebfd1;border-radius:14px;overflow:hidden;background:#fff;text-align:center">
          <div style="background:#e4edf6;padding:9px 14px;font-size:17px;font-weight:900">🏪 بيانات المحل</div>
          <div style="padding:16px 12px;font-size:23px;font-weight:900">توزيعات عصام البطاينه</div>
          <div style="width:115px;height:5px;background:#ffcc28;border-radius:5px;margin:0 auto 12px"></div>
        </div>
      </div>
      <div style="text-align:center;margin:4px 0 10px;font-size:18px;font-weight:900"><span style="background:#e5edf7;border-radius:30px;padding:8px 22px">حالة الطلب: <span style="color:#b77900">⏳ طلب جديد</span></span></div>
      <table style="width:100%;border-collapse:collapse;text-align:center;font-size:15px;table-layout:fixed;flex:none">
        <thead><tr style="background:#06294c;color:white">
          <th style="padding:11px 5px;width:8%">#</th><th style="padding:11px 5px;width:37%">المنتج</th><th style="padding:11px 5px;width:13%">الكمية</th><th style="padding:11px 5px;width:14%">سعر الوحدة</th><th style="padding:11px 5px;width:14%">الخصم</th><th style="padding:11px 5px;width:14%">الإجمالي</th>
        </tr></thead>
        <tbody>
          ${items.map((x,i)=>`<tr style="background:${i%2===0?'#e8f0f8':'#ffffff'};color:#071f42">
            <td style="padding:11px 4px;border:1px solid #bdcbd9;font-weight:800">${i+1}</td>
            <td style="padding:11px 5px;border:1px solid #bdcbd9;font-weight:800;word-break:break-word">${esc(x.p.name)}</td>
            <td style="padding:11px 4px;border:1px solid #bdcbd9;font-weight:800">${x.qty}</td>
            <td style="padding:11px 4px;border:1px solid #bdcbd9">${money(invoiceUnitPrice(x.p))} د.أ</td>
            <td style="padding:11px 4px;border:1px solid #bdcbd9;color:#16833b">${codeApplied && getProductDiscount(x.p) === 0 ? 'كود ' + Number(discountPercent || 0) + '%' : (hasWholesalePrice(x.p)?'سعر جملة':getProductDiscount(x.p)+'%')}</td>
            <td style="padding:11px 4px;border:1px solid #bdcbd9;font-weight:900">${money(invoiceUnitPrice(x.p)*x.qty)} د.أ</td>
          </tr>`).join('')}
        </tbody>
      </table>
      <div style="margin:18px 0 0 auto;width:75%;background:#06294c;border-radius:15px;padding:13px 16px;box-sizing:border-box;color:white;flex:none">
        <div style="display:flex;justify-content:space-between;font-size:19px;font-weight:800;padding:4px 8px"><span>إجمالي الأصناف:</span><span>${money(subtotal)} د.أ</span></div>
        <div style="display:flex;justify-content:space-between;font-size:19px;font-weight:800;padding:8px;margin:5px 0;background:#104675;border-radius:10px"><span>الخصم:</span><span>${money(discount)} د.أ</span></div>
        ${codeDiscount > 0 ? `<div style="display:flex;justify-content:space-between;font-size:18px;font-weight:800;padding:7px 8px;background:#17603e;border-radius:10px"><span>خصم كود ${esc(discountCode)} (${Number(discountPercent || 0)}%):</span><span>${money(codeDiscount)} د.أ</span></div>` : ''}
        ${loyaltyDiscount > 0 ? `<div style="display:flex;justify-content:space-between;font-size:18px;font-weight:800;padding:7px 8px;background:#17603e;border-radius:10px"><span>خصم نقاط الولاء (${redeemPoints} نقطة):</span><span>${money(loyaltyDiscount)} د.أ</span></div>` : ''}
        <div style="display:flex;justify-content:space-between;font-size:23px;font-weight:900;padding:10px 12px;background:#ffcc28;color:#061f42;border-radius:10px"><span>المجموع النهائي:</span><span>${money(finalTotal)} د.أ</span></div>
      </div>
      <div style="margin-top:auto;background:#06294c;color:white;border-top:6px solid #ffcc28;border-radius:0 0 18px 18px;text-align:center;padding:18px;font-size:24px;font-weight:900;flex:none">🛍️ شكراً لثقتكم بنا</div>
    `;

    const preview = document.createElement('div');
    preview.id = 'invoicePreview';
    preview.style.cssText = 'margin:25px auto;padding:15px;background:#f1f5f9;border-radius:12px;text-align:center;max-width:850px';
    const heading = document.createElement('h2');
    heading.textContent = '🧾 فاتورتك';
    preview.appendChild(heading);
    preview.appendChild(invoice);
    const oldPreview = document.getElementById('invoicePreview');
    if (oldPreview) oldPreview.remove();
    const msg = document.getElementById('message');
    msg.insertAdjacentElement('afterend', preview);

    try {
        const canvas = await html2canvas(invoice,{scale:2,backgroundColor:'#ffffff',useCORS:true});
        const imageURL = canvas.toDataURL('image/png');
        const image = document.createElement('img');
        image.src = imageURL;
        image.alt = 'فاتورة الطلب';
        image.style.cssText = 'width:100%;max-width:794px;height:auto;display:block;margin:auto';
        invoice.replaceWith(image);
        const saveButton = document.createElement('button');
        saveButton.type = 'button';
        saveButton.textContent = '📥 حفظ صورة الفاتورة';
        saveButton.style.cssText = 'background:#16833b;color:white;padding:14px 25px;border:0;border-radius:10px;font-size:17px;font-weight:bold;margin:15px auto;display:block;cursor:pointer';
        saveButton.onclick = () => { const link=document.createElement('a'); link.href=imageURL; link.download=`invoice-${orderId}.png`; link.click(); };
        preview.appendChild(saveButton);

        const pdfButton = document.createElement('button');
        pdfButton.type = 'button';
        pdfButton.textContent = '📄 حفظ الفاتورة PDF';
        pdfButton.style.cssText = 'background:#06294c;color:#ffcc28;padding:14px 25px;border:0;border-radius:10px;font-size:17px;font-weight:bold;margin:8px auto 15px;display:block;cursor:pointer';
        pdfButton.onclick = async () => {
            if (!window.html2pdf) {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
                script.async = true;
                document.body.appendChild(script);
                await new Promise((resolve, reject) => {
                    script.onload = resolve;
                    script.onerror = reject;
                });
            }
            if (window.html2pdf) {
                await window.html2pdf().set({
                    margin: 0,
                    filename: `invoice-${orderId}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
                    jsPDF: { unit: 'px', format: [794, 1122], orientation: 'portrait' }
                }).from(image).save();
            } else {
                alert('ميزة PDF غير متاحة حالياً. احفظ صورة الفاتورة بدلاً منها.');
            }
        };
        preview.appendChild(pdfButton);
        preview.scrollIntoView({behavior:'smooth'});
    } catch(error) {
        console.error(error);
        preview.innerHTML += '<p style="color:red">تعذر إنشاء صورة الفاتورة. حاول تحديث الصفحة.</p>';
    }
}

// تحديث العدادات كل ثانية دون إعادة رسم المنتجات
let offerExpiryRefreshPending = false;
function updateOfferCountdowns() {
    let expiredNow = false;
    document.querySelectorAll('.offer-countdown[data-end]').forEach(el => {
        const remaining = Date.parse(el.dataset.end) - Date.now();
        if (!Number.isFinite(remaining) || remaining <= 0) {
            el.textContent = 'انتهى العرض';
            if (el.dataset.expiredHandled !== '1') {
                el.dataset.expiredHandled = '1';
                expiredNow = true;
            }
            return;
        }
        const total = Math.floor(remaining / 1000);
        const days = Math.floor(total / 86400);
        const hours = Math.floor((total % 86400) / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const seconds = total % 60;
        el.textContent = days
            ? `ينتهي خلال: ${days} يوم ${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`
            : `ينتهي خلال: ${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
    });
    if (expiredNow && !offerExpiryRefreshPending) {
        offerExpiryRefreshPending = true;
        const offersPage = !document.getElementById('categoryProductsPage')?.hidden &&
            document.getElementById('selectedCategoryTitle')?.textContent.includes('العروض');
        loadProducts().then(() => {
            if (offersPage) selectOffers();
            offerExpiryRefreshPending = false;
        }).catch(() => { offerExpiryRefreshPending = false; });
    }
}
setInterval(updateOfferCountdowns, 1000);
updateOfferCountdowns();

// البحث والتصنيف
document.getElementById('search').addEventListener('input', () => { renderProducts(); renderHomeCategorySections(); });
document.getElementById('category').addEventListener('change', renderProducts);
document.getElementById('redeemPointsInput')?.addEventListener('input', renderCart);
document.getElementById('discountCodeInput')?.addEventListener('input', renderCart);


// إرسال الطلب
document.getElementById('orderForm').addEventListener('submit', async e => {
    e.preventDefault();

    const msg = document.getElementById('message');

    const items = Object.entries(cart)
        .filter(([id, n]) => n > 0)
        .map(([id, n]) => ({
            p: allProducts.find(x => x.id === Number(id)),
            qty: n
        }))
        .filter(x => x.p);

    if (!items.length) {
        msg.textContent = 'أضف منتجات إلى السلة أولًا.';
        return;
    }

    const f = new FormData(e.target);

    msg.textContent = 'جارٍ إرسال الطلب…';

    const rpcItems = items.map(x => ({
        product_id: x.p.id,
        quantity: x.qty
    }));

    const redeemInput = document.getElementById('redeemPointsInput');
    const redeemPoints = Number(redeemInput?.value || 0);
    const cartTotal = items.reduce((sum, item) => sum + finalPrice(item.p) * item.qty, 0);
    if (!Number.isInteger(redeemPoints) || redeemPoints < 0 ||
        redeemPoints % 100 !== 0 || redeemPoints > availableLoyaltyPoints ||
        redeemPoints / 100 > cartTotal) {
        msg.textContent = 'راجع عدد نقاط الولاء قبل إرسال الطلب.';
        return;
    }

    const { data: orderId, error } = await sb.rpc(
        'submit_store_order_with_points',
        {
            p_shop_name: f.get('shop_name'),
            p_customer_name: f.get('customer_name'),
            p_phone: f.get('phone'),
            p_address: f.get('address') || '',
            p_notes: f.get('notes') || '',
            p_items: rpcItems,
            p_redeem_points: redeemPoints,
            p_discount_code: document.getElementById('discountCodeInput')?.value.trim() || null
        }
    );

    if (error) {
        msg.textContent = 'لم ينجح إرسال الطلب: ' + error.message;
        return;
    }

    const customer = {
        shop_name: f.get('shop_name'),
        customer_name: f.get('customer_name'),
        phone: f.get('phone'),
        address: f.get('address') || ''
    };

    try {
        await downloadInvoice(orderId, customer, items, redeemPoints, document.getElementById('discountCodeInput')?.value.trim() || '', Number(document.getElementById('discountCodeInput')?.dataset.discountPercent || 0));
    } catch (invoiceError) {
        console.error('Invoice error:', invoiceError);

        alert(
            'تم إرسال الطلب، لكن تعذر إنشاء الفاتورة. يرجى المحاولة مرة أخرى.'
        );
    }

    cart = {};
    if (document.getElementById('discountCodeInput')) document.getElementById('discountCodeInput').value = '';
    saveCart();
    renderCart();

    e.target.reset();
    if (redeemInput) redeemInput.value = '0';

    msg.innerHTML = `
        <div style="background:#e8f8ee;color:#16763b;padding:16px;border-radius:12px;text-align:center;font-weight:800;font-size:17px;margin-top:12px">
            ✅ تم إرسال طلبك بنجاح!
            <br>
            <small style="font-size:14px;font-weight:600">
                رقم طلبك: ${esc(orderId)}
                <br>
                شكراً لثقتك بنا ❤️
            </small>
        </div>
    `;

    const { data: { user: loyaltyUser } } = await sb.auth.getUser();
    if (loyaltyUser) await loadCustomerLoyaltyPoints(loyaltyUser.id);

    setTimeout(() => {
        msg.innerHTML = '';
    }, 5000);
});


// تشغيل المتجر عند فتح الموقع
async function initializeStore() {
    console.log('بدأ تشغيل المتجر');

    try {
        console.log('بدأ تحميل الأصناف');

        // تحميل الأصناف والمنتجات بالتوازي لتقليل وقت فتح الصفحة
        await Promise.all([loadCategories(), loadProducts()]);

        console.log('انتهى تحميل الأصناف والمنتجات');

        renderCart();

        const { data: { user } } = await sb.auth.getUser();

        if (user) {
            await loadCustomerProfile();
        }

    } catch (error) {
        console.error('خطأ تشغيل المتجر:', error);
    }
}

initializeStore();


// ===== حسابي - تسجيل الدخول وإنشاء الحساب =====

const accountLogin = document.getElementById('accountLogin');
const accountSignup = document.getElementById('accountSignup');
const accountProfile = document.getElementById('accountProfile');
const accountMessage = document.getElementById('accountMessage');

document.getElementById('showSignup').onclick = () => {
    accountLogin.hidden = true;
    accountSignup.hidden = false;
    document.getElementById('customerLoginForm').hidden = true;
    document.getElementById('accountLoginTrigger').hidden = false;
    accountMessage.textContent = '';
};

document.getElementById('showLogin').onclick = () => {
    accountSignup.hidden = true;
    accountLogin.hidden = false;
    document.getElementById('customerLoginForm').hidden = true;
    document.getElementById('accountLoginTrigger').hidden = false;
    accountMessage.textContent = '';
};


// إنشاء حساب
document.getElementById('customerSignupForm').addEventListener('submit', async e => {
    e.preventDefault();

    const name = document.getElementById('signupName').value.trim();
    const phone = document.getElementById('signupPhone').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;

    accountMessage.textContent = 'جارٍ إنشاء الحساب...';

    const { error } = await sb.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: name,
                phone: phone
            }
        }
    });

    if (error) {
        accountMessage.textContent =
            'تعذر إنشاء الحساب: ' + error.message;
        return;
    }

    accountMessage.textContent =
        'تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب إذا طُلب منك ذلك.';
});


// تسجيل الدخول
document.getElementById('customerLoginForm').addEventListener('submit', async e => {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    accountMessage.textContent = 'جارٍ تسجيل الدخول...';
    const submitButton = e.submitter || document.querySelector('#customerLoginForm button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'جارٍ التحقق...';
    }

    try {
        const { error } = await sb.auth.signInWithPassword({ email, password });

        if (error) {
            accountMessage.textContent = 'تعذر تسجيل الدخول: ' + error.message;
            return;
        }

        await loadProducts();
        await loadCustomerProfile();

        if (accountProfile.hidden) {
            accountMessage.textContent = 'تم تسجيل الدخول، لكن تعذر تحميل بيانات الحساب. حاول تحديث الصفحة أو تواصل معنا.';
        }
    } catch (err) {
        console.error('Customer login flow error:', err);
        accountMessage.textContent = 'تم التحقق من بيانات الدخول لكن حدث خطأ أثناء تحميل الحساب: ' + (err?.message || 'خطأ غير معروف');
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = 'تسجيل الدخول ←';
        }
    }
});


// تحميل رصيد نقاط الولاء وسجل الحركات
async function loadCustomerLoyaltyPoints(userId) {
    const balanceEl = document.getElementById('loyaltyPointsBalance');
    const valueEl = document.getElementById('loyaltyPointsValue');
    const historyEl = document.getElementById('loyaltyPointsHistory');
    if (!balanceEl || !valueEl || !historyEl) return;

    historyEl.textContent = 'جارٍ تحميل الحركات...';

    const [{ data: balance, error: balanceError }, { data: entries, error: entriesError }] = await Promise.all([
        sb.rpc('get_my_loyalty_points_balance'),
        sb.from('loyalty_points_ledger')
            .select('points,entry_type,description,created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(10)
    ]);

    if (balanceError || entriesError) {
        historyEl.textContent = 'تعذر تحميل نقاط الولاء حالياً.';
        console.error('Loyalty points error:', balanceError || entriesError);
        return;
    }

    const points = Number(balance || 0);
    availableLoyaltyPoints = points;
    balanceEl.textContent = String(points);
    valueEl.textContent = (points / 100).toFixed(2);

    const labels = {
        earn: 'إضافة نقاط من فاتورة مكتملة',
        reversal: 'إلغاء نقاط فاتورة',
        redeem: 'استخدام نقاط',
        adjustment: 'تعديل إداري'
    };

    historyEl.innerHTML = entries?.length ? entries.map(entry => {
        const positive = Number(entry.points) > 0;
        const sign = positive ? '+' : '';
        const color = positive ? '#087a45' : '#b42318';
        return `
            <div style="display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #e8e2cc;flex-wrap:wrap">
                <span>${esc(entry.description || labels[entry.entry_type] || 'حركة نقاط')}<small style="display:block;color:#788391">${new Date(entry.created_at).toLocaleDateString('ar-JO')}</small></span>
                <b style="color:${color}">${sign}${entry.points} نقطة</b>
            </div>
        `;
    }).join('') : '<p style="color:#788391">لا توجد حركات نقاط حتى الآن.</p>';

    const redeemBox = document.getElementById('redeemPointsBox');
    const redeemInput = document.getElementById('redeemPointsInput');
    if (redeemBox) redeemBox.hidden = false;
    if (redeemInput) redeemInput.max = String(Math.floor(points / 100) * 100);
    renderCart();
}


// تحميل كود الخصم الخاص بزبون المفرق
async function loadCustomerDiscountCode(profile) {
    const card = document.getElementById('myDiscountCodeCard');
    const list = document.getElementById('myDiscountCodeList');
    const checkoutBox = document.getElementById('customerDiscountCodeBox');
    const accountCodeSection = document.getElementById('discountCodeAccordion');
    const codeMessage = document.getElementById('discountCodeMessage');
    if (!card || !list) return;
    if (checkoutBox) checkoutBox.hidden = false;

    const { data, error } = await sb.rpc('get_my_discount_code');
    if (error) {
        card.hidden = true;
        if (accountCodeSection) accountCodeSection.hidden = true;
        console.error('Discount codes load:', error);
        return;
    }
    const codes = data || [];
    if (!codes.length) {
        card.hidden = true;
        if (accountCodeSection) accountCodeSection.hidden = true;
        list.innerHTML = '<p>لا توجد أكواد خصم متاحة لحسابك حالياً.</p>';
        if (codeMessage) codeMessage.textContent = 'إذا وصلك كود خصم، أدخله هنا واضغط تطبيق.';
        return;
    }

    card.hidden = false;
    if (accountCodeSection) accountCodeSection.hidden = false;
    list.replaceChildren();
    codes.forEach((item, index) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'my-discount-code-item';
        wrapper.style.cssText = 'background:#102f53;border:1px solid #4b91c4;border-radius:14px;padding:14px;margin:12px 0;text-align:center';
        const title = document.createElement('h3');
        title.textContent = '🎁 كود الخصم ' + (index + 1);
        const code = document.createElement('input');
        code.type = 'text';
        code.readOnly = true;
        code.value = String(item.code || '').trim().toUpperCase();
        code.setAttribute('dir', 'ltr');
        code.setAttribute('aria-label', 'كود الخصم');
        code.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin:14px 0;padding:20px 10px;min-height:76px;border:2px solid #ffd43b;border-radius:12px;background:#fff3b0;color:#09294a;font-family:Cairo,Arial,sans-serif;font-size:27px;font-weight:900;letter-spacing:2px;text-align:center;opacity:1;outline:none;direction:ltr';
        code.style.setProperty('color', '#09294a', 'important');
        code.style.setProperty('-webkit-text-fill-color', '#09294a', 'important');
        code.style.setProperty('background-color', '#fff3b0', 'important');
        code.style.setProperty('font-size', '27px', 'important');
        code.style.setProperty('font-weight', '900', 'important');
        code.style.setProperty('opacity', '1', 'important');
        const status = document.createElement('p');
        status.textContent = item.used_at ? 'تم استخدام هذا الكود بتاريخ ' + new Date(item.used_at).toLocaleDateString('ar-JO') : 'متاح للاستخدام عند الطلب — خصم ' + Number(item.discount_percent || 0) + '%';
        status.style.cssText = 'display:block;margin:12px 0;padding:14px 10px;border-radius:10px;background:#12395e;color:#ffffff;font-family:Cairo,Arial,sans-serif;font-size:18px;font-weight:800;line-height:1.8;text-align:center;opacity:1';
        status.style.setProperty('color', '#ffffff', 'important');
        status.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
        status.style.setProperty('background-color', '#12395e', 'important');
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.textContent = '📋 نسخ الكود';
        copy.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(code.value);
                copy.textContent = '✅ تم نسخ الكود';
            } catch (_) {
                window.prompt('انسخ كود الخصم:', code.value);
            }
        });
        wrapper.append(title, code, status, copy);
        list.appendChild(wrapper);
    });

    // لا نضع كوداً عاماً تلقائياً في السلة؛ الزبون يختار الكود الذي يريد استخدامه.
    if (codeMessage) codeMessage.textContent = 'أدخل أحد الأكواد الظاهرة أعلاه في السلة واضغط تطبيق.';
}

async function applyDiscountCode() {
    const input = document.getElementById('discountCodeInput');
    const message = document.getElementById('discountCodeMessage');
    if (!input) return;
    const code = input.value.trim().toUpperCase();
    if (!code) {
        if (message) message.textContent = 'أدخل كود الخصم أولاً.';
        delete input.dataset.validCode;
        delete input.dataset.discountPercent;
        renderCart();
        return;
    }
    if (message) message.textContent = 'جارٍ التحقق من كود الخصم...';
    const { data, error } = await sb.rpc('validate_store_discount_code', { p_code: code });
    const result = Array.isArray(data) ? data[0] : data;
    if (error || !result?.valid) {
        delete input.dataset.validCode;
        delete input.dataset.discountPercent;
        if (message) message.textContent = result?.message || error?.message || 'الكود غير صالح لهذا الحساب.';
        renderCart();
        return;
    }
    input.dataset.validCode = code;
    input.dataset.discountPercent = String(Number(result.discount_percent || 0));
    input.value = code;
    if (message) message.textContent = '✅ ' + (result.message || 'تم تفعيل الكود') + ' — خصم ' + Number(result.discount_percent) + '% على المنتجات المؤهلة.';
    renderCart();
}
// تحميل بيانات حساب الزبون
async function loadCustomerProfile() {
    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) {
        accountMessage.textContent = 'يرجى تسجيل الدخول.';
        return;
    }

    const { data, error } = await sb
        .from('customer_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    if (error) {
        accountMessage.textContent =
            'تعذر تحميل بيانات الحساب: ' + error.message;
        return;
    }

    accountLogin.hidden = true;
    accountSignup.hidden = true;
    accountProfile.hidden = false;

    document.getElementById('profileNameInput').value =
        data.full_name || '';

    document.getElementById('profileEmail').textContent =
        'البريد الإلكتروني: ' + (user.email || '');

    document.getElementById('profilePhoneInput').value =
        data.phone || '';




// تعبئة بيانات الطلب تلقائياً من الحساب
document.getElementById('orderCustomerName').value =
    data.full_name || '';

document.getElementById('orderPhone').value =
    data.phone || '';

document.getElementById('orderShopName').value =
    data.store_name || data.full_name || '';



    const wholesaleForm = document.getElementById('wholesaleForm');
    const wholesaleStatus = document.getElementById('wholesaleStatus');

    document.getElementById('wholesaleStoreName').value =
        data.store_name || '';

    document.getElementById('wholesaleCity').value =
        data.city || '';

    const merchantState = data.merchant_status || 'none';
    const merchantStateLabels = {
        approved: 'حساب تاجر جملة مفعل',
        pending: 'طلبك قيد المراجعة',
        rejected: 'تم رفض طلب تاجر الجملة',
        none: 'لم يتم تقديم طلب جملة بعد'
    };

    if (merchantState === 'approved') {
        wholesaleStatus.textContent = '✅ تمت الموافقة على حسابك كتاجر جملة، وأسعار الجملة متاحة لحسابك.';
        wholesaleForm.hidden = true;
    } else if (merchantState === 'pending') {
        wholesaleStatus.textContent = '⏳ وصل طلبك بنجاح، والإدارة تراجعه حالياً. ستظهر أسعار الجملة بعد الموافقة.';
        wholesaleForm.hidden = true;
    } else if (merchantState === 'rejected') {
        wholesaleStatus.textContent = '❌ لم تتم الموافقة على الطلب. راجع بياناتك وعدّلها ثم أعد التقديم.';
        wholesaleForm.hidden = false;
    } else {
        wholesaleStatus.textContent = 'يمكنك التسجيل كتاجر جملة للاستفادة من أسعار التجار.';
        wholesaleForm.hidden = false;
    }

    wholesaleStatus.className = 'wholesale-status-message wholesale-status-' + merchantState;
    const wholesaleDetails = document.getElementById('wholesaleDetails');
    wholesaleDetails.replaceChildren();

    const detailsTitle = document.createElement('h4');
    detailsTitle.className = 'wholesale-details-title';
    detailsTitle.textContent = 'معلومات حسابك التجاري';
    wholesaleDetails.appendChild(detailsTitle);

    const detailRows = [
        ['اسم التاجر', data.full_name],
        ['البريد الإلكتروني', user.email],
        ['رقم الهاتف', data.phone],
        ['اسم المحل', data.store_name],
        ['المدينة', data.city],
        ['حالة الحساب', merchantStateLabels[merchantState] || 'غير محددة']
    ];

    detailRows.forEach(([label, value]) => {
        if (value === null || value === undefined || String(value).trim() === '') return;
        const row = document.createElement('div');
        row.className = 'wholesale-detail-row';
        const name = document.createElement('span');
        name.className = 'wholesale-detail-label';
        name.textContent = label;
        const content = document.createElement('strong');
        content.className = 'wholesale-detail-value';
        content.textContent = String(value);
        row.append(name, content);
        wholesaleDetails.appendChild(row);
    });
    await loadCustomerDiscountCode(data);
    await loadCustomerOrders();
    await loadCustomerLoyaltyPoints(user.id);
    await loadStoreInbox();

    accountMessage.textContent = '';
}


// تحميل طلبات الزبون
async function loadCustomerOrders() {
    const container = document.getElementById('customerOrders');

    container.innerHTML = '<p>جارٍ تحميل طلباتك...</p>';

    if (!document.getElementById('customerOrdersStyle')) {
        const style = document.createElement('style');

        style.id = 'customerOrdersStyle';

        style.textContent = `
            .customer-order {
                background: #fff;
                border: 1px solid #ffbf18;
                border-radius: 16px;
                padding: 15px;
                margin: 16px 0;
                box-shadow: 0 4px 12px rgba(8,43,92,0.10);
                color: #082b5c;
                direction: rtl;
            }

            .customer-order-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 10px;
                margin-bottom: 14px;
            }

            .customer-order-number {
                font-size: 17px;
                font-weight: 800;
                color: #082b5c;
            }

            .customer-order-date {
                color: #64748b;
                font-size: 13px;
                margin-top: 5px;
            }

            .customer-order-status {
                padding: 7px 13px;
                border-radius: 30px;
                font-size: 13px;
                font-weight: bold;
            }

            .customer-order-table {
                width: 100%;
                border-collapse: collapse;
                margin: 12px 0;
                border-radius: 10px;
                overflow: hidden;
                font-size: 14px;
            }

            .customer-order-table th {
                background: #082b5c;
                color: #ffbf18;
                padding: 10px 5px;
            }

            .customer-order-table td {
                padding: 10px 5px;
                text-align: center;
                border: 1px solid #e2e8f0;
                color: #102b50;
            }

            .customer-order-total {
                background: #fff4cc;
                border-right: 5px solid #ffbf18;
                border-radius: 10px;
                padding: 12px;
                font-size: 18px;
                font-weight: 900;
                color: #082b5c;
                margin-top: 12px;
            }

            .customer-edit-btn {
                background: #082b5c;
                color: white;
                border: 2px solid #ffbf18;
                border-radius: 30px;
                padding: 10px 20px;
                font-size: 14px;
                font-weight: bold;
                cursor: pointer;
                margin-top: 12px;
            }

            .customer-edit-btn:active {
                transform: scale(0.97);
            }

            /* وضوح الكتابات داخل طلبات الزبون */
            #customerOrders .customer-order,
            #customerOrders .customer-order * {
                opacity: 1 !important;
                text-shadow: none !important;
            }
            #customerOrders .customer-order-number,
            #customerOrders .customer-order-date,
            #customerOrders .customer-order-table td,
            #customerOrders .customer-order-total {
                color: #102b50 !important;
            }
            #customerOrders .customer-order-table th {
                color: #ffbf18 !important;
            }
            #customerOrders .customer-order-table td {
                background: #ffffff !important;
                font-weight: 700 !important;
            }

            @media(max-width:480px) {
                .customer-order {
                    padding: 11px;
                }

                .customer-order-table {
                    font-size: 12px;
                }

                .customer-order-table th,
                .customer-order-table td {
                    padding: 8px 3px;
                }

                .customer-order-total {
                    font-size: 16px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) {
        container.innerHTML =
            '<p>يرجى تسجيل الدخول لعرض طلباتك.</p>';
        return;
    }

    const { data: orders, error } = await sb
        .from('orders')
        .select('id, shop_name, total, status, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error) {
        container.innerHTML =
            '<p>تعذر تحميل الطلبات: ' + esc(error.message) + '</p>';
        return;
    }

    if (!orders || orders.length === 0) {
        container.innerHTML =
            '<p class="muted">لا توجد طلبات سابقة حتى الآن.</p>';
        return;
    }

    // جلب تفاصيل الأصناف باستعلام مستقل لضمان ظهورها في سجل الطلبات
    const orderIds = orders.map(order => order.id);
    const { data: orderItems, error: itemsError } = await sb
        .from('order_items')
        .select('order_id, product_id, product_name, quantity, price, subtotal')
        .in('order_id', orderIds);

    if (itemsError) {
        container.innerHTML =
            '<p>تعذر تحميل أصناف الطلبات: ' + esc(itemsError.message) + '</p>';
        return;
    }

    const itemsByOrder = {};
    (orderItems || []).forEach(item => {
        const key = String(item.order_id);
        if (!itemsByOrder[key]) itemsByOrder[key] = [];
        itemsByOrder[key].push(item);
    });

    orders.forEach(order => {
        order.order_items = itemsByOrder[String(order.id)] || [];
    });

    const statusNames = {
        new: 'طلب جديد',
        pending: 'قيد الانتظار',
        processing: 'قيد التجهيز',
        completed: 'مكتمل',
        cancelled: 'ملغي'
    };

    const statusColors = {
        new: 'background:#fff4cc;color:#805500;',
        pending: 'background:#fff4cc;color:#805500;',
        processing: 'background:#dbeafe;color:#1d4ed8;',
        completed: 'background:#dcfce7;color:#15803d;',
        cancelled: 'background:#fee2e2;color:#b91c1c;'
    };

    container.innerHTML = orders.map(order => `
        <div class="customer-order" id="customer-order-${order.id}">
            <div class="customer-order-header">
                <div>
                    <div class="customer-order-number">
                        🧾 طلب رقم #${esc(order.id)}
                    </div>

                    <div class="customer-order-date">
                        📅 ${new Date(order.created_at).toLocaleDateString('ar-JO')}
                    </div>

                    <div class="customer-order-date">
                        🏪 اسم محل الزبون: ${esc(order.shop_name || '—')}
                    </div>
                </div>

                <span class="customer-order-status"
                    style="${statusColors[order.status] || 'background:#e2e8f0;color:#334155;'}">
                    ${esc(statusNames[order.status] || order.status)}
                </span>
            </div>

            <table class="customer-order-table">
                <thead>
                    <tr>
                        <th>المنتج</th>
                        <th>الكمية</th>
                        <th>سعر الوحدة</th>
                        <th>الإجمالي</th>
                    </tr>
                </thead>

                <tbody>
                    ${(order.order_items || []).map(item => `
                        <tr>
                            <td>${esc(item.product_name || '')}</td>
                            <td>${Number(item.quantity || 0)}</td>
                            <td>${money(item.price)} د.أ</td>
                            <td>${money(item.subtotal)} د.أ</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>

            <div class="customer-order-total">
                💰 المجموع الكلي: ${money(order.total)} د.أ
            </div>

            <button type="button" class="customer-edit-btn" onclick="printCustomerInvoice(${order.id})">🖨️ إعادة طباعة الفاتورة</button>
            ${['new', 'pending'].includes(order.status) ? `
                <button type="button" class="customer-edit-btn"
                    onclick="editCustomerOrder(${order.id})">
                    ✏️ تعديل الطلب
                </button>
            ` : ''}
        </div>
    `).join('');
}


// تعديل الطلب
async function editCustomerOrder(orderId) {
    const container = document.getElementById(
        'customer-order-' + orderId
    );

    const { data: order, error } = await sb
        .from('orders')
        .select('id, status, order_items(product_id, product_name, quantity)')
        .eq('id', orderId)
        .single();

    if (error || !order) {
        alert('تعذر تحميل الطلب.');
        return;
    }

    if (!['new', 'pending'].includes(order.status)) {
        alert('لا يمكن تعديل هذا الطلب.');
        return;
    }

    const productsOptions = allProducts
        .filter(p => p.is_active)
        .map(p => `
            <option value="${p.id}">
                ${esc(p.name)} — ${money(finalPrice(p))} د.أ
            </option>
        `).join('');

    container.insertAdjacentHTML('beforeend', `
        <div class="edit-order-box">
            <h4>✏️ تعديل المنتجات والكميات</h4>

            <div id="edit-items-${orderId}">
                ${order.order_items.map(item => `
                    <div class="edit-order-row" style="margin:10px 0">
                        <span>${esc(item.product_name)}</span>

                        <input type="number" min="1" step="1"
                            value="${item.quantity}"
                            data-product-id="${item.product_id}"
                            class="edit-order-qty">

                        <button type="button"
                            onclick="this.parentElement.remove()">
                            حذف
                        </button>
                    </div>
                `).join('')}
            </div>

            <select id="add-product-${orderId}">
                <option value="">اختر منتجاً لإضافته</option>
                ${productsOptions}
            </select>

            <input type="number" id="add-qty-${orderId}"
                min="1" step="1" value="1" placeholder="الكمية">

            <button type="button" onclick="addProductToEdit(${orderId})">
                إضافة منتج
            </button>

            <button type="button" onclick="saveCustomerOrder(${orderId})">
                💾 حفظ التعديلات
            </button>

            <button type="button" onclick="this.parentElement.remove()">
                إلغاء
            </button>
        </div>
    `);
}


// إضافة منتج أثناء تعديل الطلب
function addProductToEdit(orderId) {
    const select = document.getElementById('add-product-' + orderId);
    const qtyInput = document.getElementById('add-qty-' + orderId);

    const productId = Number(select.value);
    const qty = Number(qtyInput.value);

    if (!productId || !Number.isInteger(qty) || qty < 1) {
        alert('اختر منتجاً وأدخل كمية صحيحة.');
        return;
    }

    const product = allProducts.find(p => p.id === productId);

    if (!product) {
        alert('المنتج غير متوفر.');
        return;
    }

    const host = document.getElementById('edit-items-' + orderId);

    const existing = host.querySelector(
        `[data-product-id="${productId}"]`
    );

    if (existing) {
        existing.value = Number(existing.value) + qty;
    } else {
        host.insertAdjacentHTML('beforeend', `
            <div class="edit-order-row" style="margin:10px 0">
                <span>${esc(product.name)}</span>

                <input type="number" min="1" step="1" value="${qty}"
                    data-product-id="${productId}"
                    class="edit-order-qty">

                <button type="button"
                    onclick="this.parentElement.remove()">
                    حذف
                </button>
            </div>
        `);
    }

    select.value = '';
    qtyInput.value = '1';
}


// حفظ تعديل الطلب
async function saveCustomerOrder(orderId) {
    const host = document.getElementById('edit-items-' + orderId);

    if (!host) {
        alert('تعذر العثور على المنتجات.');
        return;
    }

    const inputs = host.querySelectorAll('.edit-order-qty');
    const items = [];

    for (const input of inputs) {
        const quantity = Number(input.value);
        const productId = Number(input.dataset.productId);

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            !Number.isInteger(productId) ||
            productId < 1
        ) {
            alert('تأكد من صحة الكميات.');
            input.focus();
            return;
        }

        items.push({
            product_id: productId,
            quantity: quantity
        });
    }

    // إلغاء الطلب إذا حذف الزبون جميع المنتجات
    if (!items.length) {
        if (!confirm('هل تريد إلغاء الطلب بالكامل؟')) return;

        const { data: { user }, error: userError } =
            await sb.auth.getUser();

        if (userError || !user) {
            alert('يرجى تسجيل الدخول.');
            return;
        }

        const { data, error } = await sb
            .from('orders')
            .update({ status: 'cancelled' })
            .eq('id', orderId)
            .eq('user_id', user.id)
            .in('status', ['new', 'pending'])
            .select('id')
            .maybeSingle();

        if (error) {
            alert('تعذر إلغاء الطلب: ' + error.message);
            return;
        }

        if (!data) {
            alert(
                'لم يتم إلغاء الطلب. تحقق من صلاحيات التعديل أو حالة الطلب.'
            );
            return;
        }

        alert('✅ تم إلغاء الطلب بنجاح.');

        await loadCustomerOrders();

        return;
    }

    const { error } = await sb.rpc('update_store_order_items', {
        p_order_id: orderId,
        p_items: items
    });

    if (error) {
        alert('تعذر حفظ التعديلات: ' + error.message);
        return;
    }

    alert('✅ تم تعديل الطلب بنجاح!');

    await loadCustomerOrders();
}


// تقديم طلب تاجر الجملة
document.getElementById('wholesaleForm').addEventListener(
    'submit',
    async function(e) {
        e.preventDefault();

        const storeName = document
            .getElementById('wholesaleStoreName')
            .value.trim();

        const city = document
            .getElementById('wholesaleCity')
            .value.trim();

        const { data: { user }, error: userError } =
            await sb.auth.getUser();

        if (userError || !user) {
            alert('يرجى تسجيل الدخول أولاً.');
            return;
        }

        // منع التاجر الذي تمت الموافقة عليه من تقديم طلب جملة مرة أخرى
        const { data: currentProfile, error: profileCheckError } = await sb
            .from('customer_profiles')
            .select('merchant_status')
            .eq('id', user.id)
            .maybeSingle();

        if (profileCheckError) {
            alert('تعذر التحقق من حالة حساب تاجر الجملة. حاول مرة أخرى.');
            return;
        }

        if (currentProfile?.merchant_status === 'approved') {
            alert('حسابك معتمد كتاجر جملة بالفعل، ولا يمكنك إرسال طلب جديد.');
            document.getElementById('wholesaleForm').hidden = true;
            document.getElementById('wholesaleStatus').textContent =
                '✅ تمت الموافقة على حسابك كتاجر جملة. لا يمكن تقديم طلب جديد.';
            return;
        }

        const { error } = await sb
            .from('customer_profiles')
            .update({
                store_name: storeName,
                city: city,
                merchant_status: 'pending'
            })
            .eq('id', user.id);

        if (error) {
            alert('تعذر إرسال الطلب: ' + error.message);
            return;
        }

        alert('✅ تم إرسال طلبك، وسيتم مراجعته من الإدارة.');

        await loadCustomerProfile();
    }
);


// تسجيل الخروج
document.getElementById('logoutBtn').addEventListener('click', async () => {
    const { error } = await sb.auth.signOut();

    if (error) {
        alert('تعذر تسجيل الخروج: ' + error.message);
        return;
    }

    accountProfile.hidden = true;
    availableLoyaltyPoints = 0;
    const redeemBox = document.getElementById('redeemPointsBox');
    if (redeemBox) redeemBox.hidden = true;
    const redeemInput = document.getElementById('redeemPointsInput');
    if (redeemInput) redeemInput.value = '0';
    accountLogin.hidden = false;
    accountSignup.hidden = true;

    accountMessage.textContent = 'تم تسجيل الخروج بنجاح.';

    await loadProducts();
});

// إعادة طباعة فاتورة طلب سابق من سجل الزبون (تنسيق A4)
async function printCustomerInvoice(orderId) {
    const { data: { user }, error: authError } = await sb.auth.getUser();
    if (authError || !user) {
        alert('يرجى تسجيل الدخول أولاً.');
        return;
    }

    const { data: order, error } = await sb
        .from('orders')
        .select('id, shop_name, customer_name, phone, address, total, status, created_at, order_items(product_name, quantity, price, subtotal)')
        .eq('id', orderId)
        .eq('user_id', user.id)
        .single();

    if (error || !order) {
        alert('تعذر تحميل الفاتورة السابقة.');
        return;
    }

    const statusNames = {new:'جديد',pending:'قيد الانتظار',processing:'قيد التجهيز',completed:'مكتمل',cancelled:'ملغي'};
    const safe = value => esc(value ?? '—');
    const w = window.open('', '_blank');
    if (!w) {
        alert('اسمح بفتح النوافذ المنبثقة لإعادة طباعة الفاتورة.');
        return;
    }

    const rows = (order.order_items || []).map((item, i) => `
        <tr><td>${i+1}</td><td>${safe(item.product_name)}</td><td>${Number(item.quantity||0)}</td>
        <td>${money(item.price)} د.أ</td><td>${money(item.subtotal)} د.أ</td></tr>`).join('');

    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>فاتورة #${order.id}</title>
    <style>
    *{box-sizing:border-box}body{font-family:Cairo,Tahoma,Arial;margin:0;color:#082b5c;background:#fff}
    .sheet{width:100%;min-height:280mm;padding:12mm;border:2px solid #082b5c}
    header{background:#082b5c;color:#fff;border-bottom:7px solid #ffbf18;padding:18px;display:flex;justify-content:space-between;align-items:center}
    h1{font-size:24px;margin:0}header small{display:block;font-size:14px;margin-top:5px}
    .meta,.details{display:flex;justify-content:space-between;gap:12px;margin:15px 0}.details section{width:50%;border:1px solid #b8c8da;border-radius:10px;padding:12px}
    .meta span{background:#eaf1fb;padding:8px 12px;border-radius:20px}
    table{width:100%;border-collapse:collapse;margin:18px 0}th{background:#082b5c;color:#ffbf18}th,td{border:1px solid #c5d2e1;padding:10px;text-align:center}
    .total{background:#082b5c;color:#fff;font-size:22px;font-weight:bold;padding:15px;text-align:center;border-radius:10px}
    footer{text-align:center;margin-top:35px;padding:18px;border-top:5px solid #ffbf18;font-weight:bold}
    @page{size:A4;margin:8mm}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.sheet{border:0}}
    </style></head><body><main class="sheet">
    <header><div><h1>توزيعات عصام البطاينه</h1><small>للأدوات الكهربائية والإنارة | 0781399164</small></div><b>🧾 فاتورة</b></header>
    <div class="meta"><span>التاريخ: ${new Date(order.created_at).toLocaleString('ar-JO')}</span><span>رقم الطلب: #${order.id}</span></div>
    <div class="details"><section><b>بيانات الزبون</b><p>الاسم: ${safe(order.customer_name)}<br>الهاتف: ${safe(order.phone)}<br>العنوان: ${safe(order.address)}</p></section><section><b>بيانات المتجر</b><p>توزيعات عصام البطاينه<br>للأدوات الكهربائية والإنارة<br>الهاتف: 0781399164</p></section></div>
    <p><b>حالة الطلب:</b> ${safe(statusNames[order.status] || order.status)}</p>
    <table><thead><tr><th>#</th><th>المنتج</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="total">المجموع النهائي: ${money(order.total)} د.أ</div><footer>شكراً لثقتكم بنا ❤️</footer></main><script>window.onload=()=>window.print();<\\/script></body></html>`);
    w.document.close();
}

// إرسال الطلبية الخاصة للزوار

const specialOrderForm=document.getElementById('specialOrderForm');
if(specialOrderForm){
 const input=document.getElementById('specialOrderImages'), preview=document.getElementById('specialOrderPreview');
 input.addEventListener('change',()=>{
  preview.replaceChildren(); const files=[...(input.files||[])];
  if(files.length>5||files.some(f=>f.size>5242880||!['image/jpeg','image/png','image/webp'].includes(f.type))){alert('مسموح حتى 5 صور JPG أو PNG أو WebP، وحجم كل صورة 5 ميغابايت.');input.value='';return;}
  files.forEach(f=>{const img=document.createElement('img');img.src=URL.createObjectURL(f);img.style.cssText='width:85px;height:85px;object-fit:cover;border-radius:9px';preview.appendChild(img);});
 });
 specialOrderForm.addEventListener('submit',async e=>{
  e.preventDefault(); const msg=document.getElementById('specialOrderMessage'),btn=document.getElementById('specialOrderSubmit'),f=new FormData(specialOrderForm),files=[...(input.files||[])];
  btn.disabled=true;msg.textContent='جارٍ إرسال الطلبية...';
  try{
   const urls=[];
   for(const original of files){
    let file=original;
    try{const bmp=await createImageBitmap(original),scale=Math.min(1,1400/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*scale));c.height=Math.max(1,Math.round(bmp.height*scale));c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close?.();const blob=await new Promise(r=>c.toBlob(r,'image/webp',0.76));if(blob&&blob.size<original.size)file=new File([blob],'order.webp',{type:'image/webp'});}catch(_){}
    const ext=file.type==='image/webp'?'webp':file.type==='image/png'?'png':'jpg',path=Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;
    const up=await sb.storage.from('special-order-images').upload(path,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;
    urls.push(sb.storage.from('special-order-images').getPublicUrl(path).data.publicUrl);
   }
   const {error}=await sb.from('special_orders').insert({customer_name:String(f.get('customer_name')).trim(),phone:String(f.get('phone')).trim(),description:String(f.get('description')).trim(),quantity:String(f.get('quantity')||'').trim()||null,notes:String(f.get('notes')||'').trim()||null,image_urls:urls});
   if(error)throw error;specialOrderForm.reset();preview.replaceChildren();msg.textContent='✅ وصلت طلبيتك بنجاح! رح نتواصل معك على رقم الهاتف.';
  }catch(err){msg.textContent='تعذر إرسال الطلبية: '+(err.message||'حاول مرة ثانية');}
  finally{btn.disabled=false;}
 });
}


// ==============================
// اشتراك إشعارات المتجر (Web Push)
// ==============================
async function enableStorePushNotifications() {
    const status = document.getElementById('pushSubscriptionStatus');
    const button = document.getElementById('enablePushNotifications');
    const say = message => { if (status) status.textContent = message; };
    try {
        if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
            say('متصفحك لا يدعم إشعارات الويب. على iPhone أضف المتجر للشاشة الرئيسية أولاً.');
            return;
        }
        if (!window.isSecureContext) {
            say('يجب فتح المتجر عبر اتصال HTTPS آمن.');
            return;
        }
        if (button) button.disabled = true;
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
            say('لم يتم السماح بالإشعارات. يمكنك تفعيلها من إعدادات المتصفح.');
            return;
        }
        const registration = await navigator.serviceWorker.ready;
        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
            const key = STORE_CONFIG.VAPID_PUBLIC_KEY;
            const padding = '='.repeat((4 - key.length % 4) % 4);
            const raw = atob((key + padding).replace(/-/g, '+').replace(/_/g, '/'));
            const applicationServerKey = Uint8Array.from(raw, ch => ch.charCodeAt(0));
            subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey
            });
        }
        const { data: { session } } = await sb.auth.getSession();
        const { data, error } = await sb.functions.invoke('push-notifications', {
            body: { action: 'subscribe', subscription: subscription.toJSON() },
            headers: session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        say('إشعارات المتجر مفعّلة على هذا الجهاز ✅');
        localStorage.setItem('store_push_enabled', '1');
        if (button) button.hidden = true;
    } catch (error) {
        console.error('Push subscription failed:', error);
        let detail = error?.message || 'حاول مرة أخرى.';
        // Supabase FunctionsHttpError keeps the server response in error.context.
        try {
            if (error?.context && typeof error.context.text === 'function') {
                const responseText = await error.context.text();
                if (responseText) {
                    try {
                        const payload = JSON.parse(responseText);
                        detail = payload.error || payload.message || responseText;
                    } catch {
                        detail = responseText;
                    }
                }
            }
        } catch (readError) {
            console.warn('Could not read push error response:', readError);
        }
        say('تعذر تفعيل الإشعارات: ' + detail);
    } finally {
        if (button) button.disabled = false;
    }
}
// Restore the enabled state after reopening the account page.
if (localStorage.getItem('store_push_enabled') === '1') {
    const savedButton = document.getElementById('enablePushNotifications');
    const savedStatus = document.getElementById('pushSubscriptionStatus');
    if (savedButton) savedButton.hidden = true;
    if (savedStatus) savedStatus.textContent = 'إشعارات المتجر مفعّلة على هذا الجهاز ✅';
}
document.getElementById('enablePushNotifications')?.addEventListener('click', enableStorePushNotifications);


/* ==============================
   إشعارات داخل المتجر
============================== */
async function loadStoreInbox() {
    const list = document.getElementById('storeNotificationList');
    const badge = document.getElementById('accountUnreadBadge');
    const notificationsBadge = document.getElementById('notificationsUnreadBadge');
    if (!list || !badge) return;
    const { data: { user }, error: authError } = await sb.auth.getUser();
    if (authError || !user) {
        list.innerHTML = '<p class="store-notification-empty">سجّل الدخول لعرض إشعارات حسابك.</p>';
        badge.hidden = true;
        if (notificationsBadge) notificationsBadge.hidden = true;
        return;
    }
    const [{ data: notifications, error }, { data: reads, error: readError }] = await Promise.all([
        sb.from('store_notifications').select('id,title,body,url,created_at').eq('active', true).order('created_at', { ascending: false }).limit(50),
        sb.from('store_notification_reads').select('notification_id').eq('user_id', user.id)
    ]);
    if (error || readError) {
        console.error('Store inbox load failed:', error || readError);
        list.innerHTML = '<p class="store-notification-empty">تعذر تحميل الإشعارات حالياً.</p>';
        return;
    }
    const readIds = new Set((reads || []).map(row => Number(row.notification_id)));
    const unread = (notifications || []).filter(item => !readIds.has(Number(item.id)));
    const unreadLabel = unread.length > 99 ? '99+' : String(unread.length);
    badge.textContent = unreadLabel;
    badge.hidden = unread.length === 0;
    if (notificationsBadge) {
        notificationsBadge.textContent = unreadLabel;
        notificationsBadge.hidden = unread.length === 0;
    }
    // Show only unread notifications in the customer's inbox.
    if (!unread.length) {
        list.innerHTML = '<p class="store-notification-empty">ما عندك إشعارات جديدة حالياً.</p>';
        return;
    }
    list.innerHTML = unread.map(item => {
        return '<article class="store-notification-item unread">' +
            '<h4>' + esc(item.title) + ' <span>جديد</span></h4>' +
            '<div class="store-notification-body"><strong>نص الإشعار:</strong><span>' + esc(item.body || 'لا يوجد نص مرفق') + '</span></div>' +
            '<small>' + new Date(item.created_at).toLocaleString('ar-JO') + '</small>' +
            '<div><button type="button" onclick="openStoreNotification(' + Number(item.id) + ', ' + JSON.stringify(item.url || '/') + ')">عرض الإشعار</button></div></article>';
    }).join('');
}

async function openStoreNotification(id, url) {
    const { data: { user }, error: authError } = await sb.auth.getUser();
    if (authError || !user) return;

    // Save the read receipt first so the unread badge is recalculated immediately.
    const { error } = await sb.from('store_notification_reads').upsert({
        notification_id: Number(id),
        user_id: user.id,
        read_at: new Date().toISOString()
    }, { onConflict: 'notification_id,user_id' });

    if (error) {
        console.error('Mark notification read failed:', error);
        alert('تعذر تحديث حالة الإشعار. حاول مرة ثانية.');
        return;
    }

    await loadStoreInbox();

    // A root link needs no navigation; keep the inbox open after reading.
    if (typeof url === 'string' && url.startsWith('/') && url !== '/') {
        window.location.href = url;
    }
}

window.openStoreNotification = openStoreNotification;

// عند فتح قسم الإشعارات، اعتبر الرسائل المعروضة مقروءة ثم حدّث العداد.
async function markStoreInboxAsSeen() {
    const { data: { user }, error: authError } = await sb.auth.getUser();
    if (authError || !user) return;

    const [{ data: notifications, error }, { data: reads, error: readError }] = await Promise.all([
        sb.from('store_notifications')
            .select('id')
            .eq('active', true)
            .order('created_at', { ascending: false })
            .limit(50),
        sb.from('store_notification_reads')
            .select('notification_id')
            .eq('user_id', user.id)
    ]);

    if (error || readError) {
        console.error('Could not mark inbox as seen:', error || readError);
        await loadStoreInbox();
        return;
    }

    const readIds = new Set((reads || []).map(row => Number(row.notification_id)));
    const unseenRows = (notifications || [])
        .filter(item => !readIds.has(Number(item.id)))
        .map(item => ({
            notification_id: Number(item.id),
            user_id: user.id,
            read_at: new Date().toISOString()
        }));

    if (unseenRows.length) {
        const { error: saveError } = await sb
            .from('store_notification_reads')
            .upsert(unseenRows, { onConflict: 'notification_id,user_id' });

        if (saveError) {
            console.error('Could not save seen notifications:', saveError);
            await loadStoreInbox();
            return;
        }
    }

    await loadStoreInbox();
}

// تحديث القائمة والعداد عند فتح قسم الإشعارات.
document.querySelectorAll('#accountProfile details').forEach(section => {
    if (section.querySelector('#storeNotificationList')) {
        section.addEventListener('toggle', () => {
            if (section.open) markStoreInboxAsSeen();
        });
    }
});

