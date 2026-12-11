
const sb = window.supabase.createClient(STORE_CONFIG.SUPABASE_URL, STORE_CONFIG.SUPABASE_PUBLISHABLE_KEY);

let allProducts = [], allCategories = [], cart = {};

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

function finalPrice(p) {
    if (hasWholesalePrice(p)) {
        return Number(p.wholesale_price);
    }

    const price = Number(p.price || 0);
    const discount = Number(p.discount_percent || 0);

    return price * (1 - discount / 100);
}


// تحميل المنتجات وأسعار الجملة للحسابات المعتمدة
async function loadProducts() {
    const { data, error } = await sb
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name');

    const host = document.getElementById('products');

    if (error) {
        host.innerHTML = '<p>تعذر تحميل المنتجات. تأكد من إعداد صلاحيات المنتجات (RLS) ثم حدّث الصفحة.</p>';
        return;
    }

    allProducts = (data || []).map(product => ({
        ...product,
        wholesale_price: null
    }));

    const { data: { user } } = await sb.auth.getUser();

    if (user) {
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
            console.warn('تعذر تحميل أسعار الجملة:', wholesaleError.message);
        }
    }

    renderProducts();
    renderDailyOffers();
    renderCart();
}





    async function loadCategories() {


alert('وصلنا لدالة تحميل الأصناف');

    const host =


 document.getElementById('categories');

    try {
        host.innerHTML = '<p>جارٍ تحميل الأصناف...</p>';

        const { data, error } = await sb
            .from('categories')
            .select('*')
            .order('name');

        if (error) throw error;

        allCategories = data || [];

        const sel = document.getElementById('category');

        sel.innerHTML = '<option value="">كل الأصناف</option>' +
            allCategories.map(c =>
                `<option value="${esc(c.name)}">${esc(c.name)}</option>`
            ).join('');

        renderCategories();

    } catch (error) {
        console.error('Categories Error:', error);

        host.innerHTML = `
            <p style="color:red">
                تعذر تحميل الأصناف: ${esc(error.message)}
            </p>
        `;
    }
}
    
    







function renderCategories() {
    const host = document.getElementById('categories');
    const selected = document.getElementById('category').value;

    host.innerHTML = `
        <div class="category-card"
             onclick="selectOffers()"
             style="cursor:pointer">
            <div style="font-size:45px;padding:25px">🔥</div>
            <h3>العروض</h3>
        </div>
    ` + (
        allCategories.length
            ? allCategories.map(c => `
                <div class="category-card ${selected === c.name ? 'active' : ''}"
                     onclick="selectCategory('${esc(c.name).replace(/'/g, '&#39;')}')">
                    ${c.image_url
                        ? `<img src="${esc(c.image_url)}" alt="${esc(c.name)}">`
                        : '<div style="font-size:45px;padding:25px">📦</div>'}
                    <h3>${esc(c.name)}</h3>
                </div>
            `).join('')
            : '<p>لا توجد أصناف حالياً</p>'
    );
}


function selectOffers() {
    document.getElementById('categoriesPage').hidden = true;
    document.getElementById('categoryProductsPage').hidden = false;
    document.getElementById('category').value = '';
    document.getElementById('selectedCategoryTitle').textContent = '🔥 العروض والخصومات';

    const q = document.getElementById('search').value.toLowerCase();

    const offers = allProducts.filter(p =>
        Number(p.discount_percent || 0) > 0 &&
        (p.name + ' ' + (p.description || '')).toLowerCase().includes(q)
    );

    document.getElementById('products').innerHTML = offers.length
        ? offers.map(p => {
            const discount = Number(p.discount_percent || 0);
            const final = finalPrice(p);

            return `
                <article class="product">
                    ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : ''}

                    ${hasWholesalePrice(p) ? `
                        <span style="background:#16833b;color:white;padding:5px 10px;border-radius:8px">
                            🏪 سعر الجملة
                        </span>
                    ` : `
                        <span style="background:#dc2626;color:white;padding:5px 10px;border-radius:8px">
                            🔥 خصم ${discount}%
                        </span>
                    `}

                    <h3>${esc(p.name)}</h3>
                    <p class="muted">${esc(p.description || p.category || '')}</p>

                    <div class="price">
                        ${!hasWholesalePrice(p) ? `
                            <span style="text-decoration:line-through;color:#888">
                                ${money(p.price)} د.أ
                            </span>
                        ` : ''}

                        <div style="color:#16a34a;font-size:22px;font-weight:bold">
                            ${money(final)} د.أ
                        </div>
                    </div>

                    <label class="quantity-label" for="qty-${p.id}">الكمية المطلوبة</label>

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
    renderProducts();

    document.getElementById('categoryProductsPage').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}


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


function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}


function renderProducts() {
    const q = document.getElementById('search').value.toLowerCase();
    const cat = document.getElementById('category').value;

    const list = allProducts.filter(p =>
        (p.name + ' ' + (p.description || '')).toLowerCase().includes(q)
        && (!cat || p.category === cat)
    );

    document.getElementById('products').innerHTML = list.length
        ? list.map(p => {
            const discount = Number(p.discount_percent || 0);
            const final = finalPrice(p);

            return `
            <article class="product">
                ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : ''}

                <h3>${esc(p.name)}</h3>
                <p class="muted">${esc(p.description || p.category || '')}</p>

                <div class="price">
                    ${hasWholesalePrice(p) ? `
                        <span style="background:#16833b;color:white;padding:4px 8px;border-radius:6px;font-size:13px">
                            🏪 سعر الجملة
                        </span>
                        <div style="color:#16a34a;font-size:22px;font-weight:bold">
                            ${money(final)} د.أ
                        </div>
                    ` : discount > 0 ? `
                        <span style="text-decoration:line-through;color:#888;font-size:14px">
                            ${money(p.price)} د.أ
                        </span>
                        <span style="background:#dc2626;color:white;padding:4px 8px;border-radius:6px;font-size:13px;margin:5px">
                            خصم ${discount}%
                        </span>
                        <div style="color:#16a34a;font-size:22px;font-weight:bold">
                            ${money(final)} د.أ
                        </div>
                    ` : `
                        ${money(p.price)} د.أ
                    `}
                </div>

                <label class="quantity-label" for="qty-${p.id}">الكمية المطلوبة</label>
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


function renderDailyOffers() {
    const section = document.getElementById('dailyOffersSection');
    const host = document.getElementById('dailyOffers');

    const offers = allProducts.filter(p =>
        Number(p.discount_percent || 0) > 0
    );

    if (!offers.length) {
        section.hidden = true;
        return;
    }

    section.hidden = false;

    host.innerHTML = offers.map(p => {
        const discount = Number(p.discount_percent || 0);
        const final = finalPrice(p);

        return `
            <article class="product">
                ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : ''}

                ${hasWholesalePrice(p) ? `
                    <span style="display:inline-block;background:#16833b;color:white;padding:5px 10px;border-radius:8px;font-weight:bold">
                        🏪 سعر الجملة
                    </span>
                ` : `
                    <span style="display:inline-block;background:#dc2626;color:white;padding:5px 10px;border-radius:8px;font-weight:bold">
                        🔥 خصم ${discount}%
                    </span>
                `}

                <h3>${esc(p.name)}</h3>
                <p class="muted">${esc(p.description || p.category || '')}</p>

                <div class="price">
                    ${!hasWholesalePrice(p) ? `
                        <span style="text-decoration:line-through;color:#888">
                            ${money(p.price)} د.أ
                        </span>
                    ` : ''}

                    <div style="color:#16a34a;font-size:22px;font-weight:bold">
                        ${money(final)} د.أ
                    </div>
                </div>

                <label class="quantity-label" for="offer-qty-${p.id}">الكمية المطلوبة</label>

                <div class="quantity-control">
                    <button type="button" onclick="changeOfferQty(${p.id}, 1)">+</button>
                    <input class="quantity-input" id="offer-qty-${p.id}" type="number" min="1" step="1" value="1">
                    <button type="button" onclick="changeOfferQty(${p.id}, -1)">−</button>
                </div>

                <button onclick="addOfferToCart(${p.id})">أضف للسلة 🛒</button>
            </article>
        `;
    }).join('');
}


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
    input.value = '1';
    showToast('🔥 تمت إضافة العرض إلى السلة');
}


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

    setTimeout(() => { toast.style.opacity = '0'; }, 4600);
    setTimeout(() => { toast.remove(); }, 5000);
}


function changeProductQty(id, delta) {
    const input = document.getElementById('qty-' + id);
    if (!input) return;

    let qty = Number(input.value) || 1;
    qty += delta;
    if (qty < 1) qty = 1;
    input.value = qty;
}


function changeOfferQty(id, delta) {
    const input = document.getElementById('offer-qty-' + id);
    if (!input) return;

    let qty = Number(input.value) || 1;
    qty += delta;
    if (qty < 1) qty = 1;
    input.value = qty;
}


function addToCart(id) {
    const p = allProducts.find(x => x.id === id);
    if (!p) return;

    const input = document.getElementById('qty-' + id);
    const qty = Number(input?.value);

    if (!Number.isInteger(qty) || qty < 1) {
        alert('أدخل كمية صحيحة لا تقل عن 1.');
        return;
    }

    cart[id] = (cart[id] || 0) + qty;
    saveCart();
    renderCart();
    input.value = '1';
    showToast('✅ تم إضافة السلعة إلى السلة بنجاح 🛒');
}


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


function renderCart() {
    const rows = Object.entries(cart)
        .filter(([id, n]) => Number(n) > 0)
        .map(([id, n]) => {
            const p = allProducts.find(x => x.id === Number(id));
            if (!p) return '';

            const discount = Number(p.discount_percent || 0);
            const final = finalPrice(p);

            return `
                <div class="cartline">
                    <span>${esc(p.name)} × ${n}</span>
                    <span>
                        ${discount > 0 && !hasWholesalePrice(p) ? `
                            <span style="text-decoration:line-through;color:#888">
                                ${money(p.price * n)}
                            </span>
                        ` : ''}
                        <b style="color:#16a34a">${money(final * n)} د.أ</b>
                        <button type="button" onclick="changeQty(${id},-1)">−</button>
                        <button type="button" onclick="changeQty(${id},1)">+</button>
                    </span>
                </div>
            `;
        }).join('');

    document.getElementById('cart').innerHTML =
        rows || '<p class="muted">السلة فارغة.</p>';

    const total = Object.entries(cart).reduce((s, [id, n]) => {
        const p = allProducts.find(x => x.id === Number(id));
        return s + (p ? finalPrice(p) * Number(n) : 0);
    }, 0);

    document.getElementById('total').textContent = money(total);

    const count = Object.entries(cart).reduce((sum, [id, qty]) => {
        const product = allProducts.find(p => p.id === Number(id));
        return sum + (product ? Number(qty) : 0);
    }, 0);

    const badge = document.getElementById('floatingCartCount');
    if (badge) badge.textContent = String(count);

    const bottomBadge = document.getElementById('bottomCartCount');
    if (bottomBadge) bottomBadge.textContent = String(count);
}


// إنشاء صورة الفاتورة
async function downloadInvoice(orderId, customer, items) {
    if (!window.html2canvas) {
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    const subtotal = items.reduce(
        (s, x) => s + Number(x.p.price || 0) * x.qty, 0
    );

    const total = items.reduce(
        (s, x) => s + finalPrice(x.p) * x.qty, 0
    );

    const discount = subtotal - total;

    const invoice = document.createElement('div');
    invoice.dir = 'rtl';
    invoice.style.cssText = `
        width:750px;
        max-width:100%;
        padding:30px;
        background:white;
        color:#10264a;
        font-family:Arial,sans-serif;
        box-sizing:border-box;
    `;

    invoice.innerHTML = `
        <div style="background:linear-gradient(135deg,#061b45,#0b3978);color:white;padding:25px 15px;border-radius:15px;text-align:center;border-bottom:6px solid #ffcc00">
            <div style="font-size:55px">💡⚡</div>
            <h1 style="margin:0;font-size:30px">توزيعات عصام البطاينه</h1>
            <h3 style="color:#ffcc00">للأدوات الكهربائية والإنارة</h3>
            <div style="background:#ffcc00;color:#082b5c;padding:10px;border-radius:30px;font-size:23px;font-weight:bold;display:inline-block">
                📞 0781399164
            </div>
            <p>جودة مضمونة • أسعار منافسة</p>
        </div>

        <h2 style="text-align:center;margin:25px">🧾 فاتورة طلب</h2>

        <div style="background:#eef3ff;padding:22px;border-radius:12px;line-height:2.2;border-right:6px solid #ffcc00;margin-top:20px">
            <h3 style="color:#082b5c;margin-top:0">📋 بيانات الطلب</h3>
            <b>رقم الطلب:</b> ${esc(orderId)}<br>
            <b>تاريخ الطلب:</b> ${new Date().toLocaleDateString('ar-JO')}<br>
            <b>اسم المحل:</b> ${esc(customer.shop_name)}<br>
            <b>اسم المسؤول:</b> ${esc(customer.customer_name)}<br>
            <b>رقم الهاتف:</b> ${esc(customer.phone)}<br>
            <b>العنوان:</b> ${esc(customer.address || 'غير محدد')}
        </div>

        <h3 style="color:#082b5c;margin-top:25px">🛒 تفاصيل المنتجات</h3>

        <table style="width:100%;border-collapse:collapse;margin-top:12px;text-align:center;font-size:14px">
            <thead>
                <tr style="background:#082b5c;color:white">
                    <th style="padding:12px 5px">المنتج</th>
                    <th style="padding:12px 5px">الكمية</th>
                    <th style="padding:12px 5px">السعر الأصلي</th>
                    <th style="padding:12px 5px">الخصم</th>
                    <th style="padding:12px 5px">بعد الخصم</th>
                    <th style="padding:12px 5px">الإجمالي</th>
                </tr>
            </thead>
            <tbody>
                ${items.map((x, i) => `
                    <tr style="background:${i % 2 === 0 ? '#f1f5fb' : '#ffffff'};color:#10264a">
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;font-weight:bold">${esc(x.p.name)}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef">${x.qty}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef">${money(x.p.price)}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;color:#dc2626">${hasWholesalePrice(x.p) ? 'سعر جملة' : Number(x.p.discount_percent || 0) + '%'}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;color:#16833b;font-weight:bold">${money(finalPrice(x.p))}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;font-weight:bold">${money(finalPrice(x.p) * x.qty)} د.أ</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

        <div style="margin-top:25px;background:#eef3ff;padding:22px;border-radius:12px;line-height:2.2;border-right:6px solid #16833b">
            ${hasWholesalePrice(items[0]?.p) ? '' : `المجموع قبل الخصم: ${money(subtotal)} د.أ<br>قيمة الخصم: ${money(discount)} د.أ`}
            <h2 style="color:#16833b;margin-bottom:0">المجموع النهائي: ${money(total)} د.أ</h2>
        </div>

        <h2 style="text-align:center;color:#082b5c;margin-top:30px">شكراً لثقتكم بنا ❤️</h2>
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
        const canvas = await html2canvas(invoice, {
            scale: 2,
            backgroundColor: '#ffffff',
            useCORS: true
        });

        const imageURL = canvas.toDataURL('image/png');

        const image = document.createElement('img');
        image.src = imageURL;
        image.alt = 'فاتورة الطلب';
        image.style.cssText = 'width:100%;max-width:750px;height:auto;border-radius:8px;display:block;margin:auto';

        invoice.replaceWith(image);

        const saveButton = document.createElement('button');
        saveButton.type = 'button';
        saveButton.textContent = '📥 حفظ صورة الفاتورة';
        saveButton.style.cssText = 'background:#16833b;color:white;padding:14px 25px;border:0;border-radius:10px;font-size:17px;font-weight:bold;margin:15px auto;display:block;cursor:pointer';

        saveButton.onclick = () => {
            const link = document.createElement('a');
            link.href = imageURL;
            link.download = `invoice-${orderId}.png`;
            link.click();
        };

        preview.appendChild(saveButton);
        preview.scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        console.error(error);
        preview.innerHTML += '<p style="color:red">تعذر إنشاء صورة الفاتورة. حاول تحديث الصفحة.</p>';
    }
}


// البحث والتصنيف
document.getElementById('search').addEventListener('input', renderProducts);
document.getElementById('category').addEventListener('change', renderProducts);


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

    const { data: orderId, error } = await sb.rpc('submit_store_order', {
        p_shop_name: f.get('shop_name'),
        p_customer_name: f.get('customer_name'),
        p_phone: f.get('phone'),
        p_address: f.get('address') || '',
        p_notes: f.get('notes') || '',
        p_items: rpcItems
    });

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
        await downloadInvoice(orderId, customer, items);
    } catch (invoiceError) {
        console.error('Invoice error:', invoiceError);
        alert('تم إرسال الطلب، لكن تعذر تنزيل الفاتورة. يرجى المحاولة مرة أخرى.');
    }

    cart = {};
    saveCart();
    renderCart();
    e.target.reset();

    msg.innerHTML = `
        <div style="background:#e8f8ee;color:#16763b;padding:16px;border-radius:12px;text-align:center;font-weight:800;font-size:17px;margin-top:12px">
            ✅ تم إرسال طلبك بنجاح!
            <br>
            <small style="font-size:14px;font-weight:600">
                رقم طلبك: ${orderId}
                <br>
                شكراً لثقتك بنا ❤️
            </small>
        </div>
    `;

    setTimeout(() => {
        msg.innerHTML = '';
    }, 5000);
});


// تحميل البيانات عند فتح الموقع




async function initializeStore() {
    console.log('بدأ تشغيل المتجر');

    try {
        console.log('بدأ تحميل الأصناف');
        await loadCategories();
        console.log('انتهى تحميل الأصناف');

        console.log('بدأ تحميل المنتجات');
        await loadProducts();
        console.log('انتهى تحميل المنتجات');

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



/* ===== حسابي - تسجيل الدخول وإنشاء الحساب ===== */

const accountLogin = document.getElementById('accountLogin');
const accountSignup = document.getElementById('accountSignup');
const accountProfile = document.getElementById('accountProfile');
const accountMessage = document.getElementById('accountMessage');

document.getElementById('showSignup').onclick = () => {
    accountLogin.hidden = true;
    accountSignup.hidden = false;
    accountMessage.textContent = '';
};

document.getElementById('showLogin').onclick = () => {
    accountSignup.hidden = true;
    accountLogin.hidden = false;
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
        accountMessage.textContent = 'تعذر إنشاء الحساب: ' + error.message;
        return;
    }

    accountMessage.textContent =
        'تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب إذا طُلب منك ذلك.';
});


// تسجيل الدخول: إعادة تحميل المنتجات بعد نجاح الدخول
document.getElementById('customerLoginForm').addEventListener('submit', async e => {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    accountMessage.textContent = 'جارٍ تسجيل الدخول...';

    const { error } = await sb.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        accountMessage.textContent = 'تعذر تسجيل الدخول: ' + error.message;
        return;
    }

    // هذا السطران يحدّثان المنتجات ويحمّلان أسعار الجملة بعد تسجيل الدخول
    await loadProducts();
    await loadCustomerProfile();
});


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
        accountMessage.textContent = 'تعذر تحميل بيانات الحساب: ' + error.message;
        return;
    }

    accountLogin.hidden = true;
    accountSignup.hidden = true;
    accountProfile.hidden = false;

    document.getElementById('profileNameInput').value = data.full_name || '';
    document.getElementById('profileEmail').textContent =
        'البريد الإلكتروني: ' + (user.email || '');

    document.getElementById('profilePhoneInput').value = data.phone || '';

    const wholesaleForm = document.getElementById('wholesaleForm');
    const wholesaleStatus = document.getElementById('wholesaleStatus');

    document.getElementById('wholesaleStoreName').value = data.store_name || '';
    document.getElementById('wholesaleCity').value = data.city || '';

    if (data.merchant_status === 'approved') {
        wholesaleStatus.textContent = '✅ تمت الموافقة على حسابك كتاجر جملة.';
        wholesaleForm.hidden = true;
    } else if (data.merchant_status === 'pending') {
        wholesaleStatus.textContent = '⏳ طلبك قيد المراجعة، بانتظار موافقة الإدارة.';
        wholesaleForm.hidden = true;
    } else if (data.merchant_status === 'rejected') {
        wholesaleStatus.textContent = '❌ تم رفض الطلب. يمكنك تعديل البيانات وإعادة التقديم.';
        wholesaleForm.hidden = false;
    } else {
        wholesaleStatus.textContent = 'يمكنك التقديم للحصول على أسعار الجملة.';
        wholesaleForm.hidden = false;
    }

    await loadCustomerOrders();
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
            @media(max-width:480px) {
                .customer-order { padding: 11px; }
                .customer-order-table { font-size: 12px; }
                .customer-order-table th,
                .customer-order-table td { padding: 8px 3px; }
                .customer-order-total { font-size: 16px; }
            }
        `;

        document.head.appendChild(style);
    }

    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) {
        container.innerHTML = '<p>يرجى تسجيل الدخول لعرض طلباتك.</p>';
        return;
    }

    const { data: orders, error } = await sb
        .from('orders')
        .select('id, shop_name, total, status, created_at, order_items(product_id, product_name, quantity, price, subtotal)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error) {
        container.innerHTML = '<p>تعذر تحميل الطلبات: ' + esc(error.message) + '</p>';
        return;
    }

    if (!orders || orders.length === 0) {
        container.innerHTML = '<p class="muted">لا توجد طلبات سابقة حتى الآن.</p>';
        return;
    }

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
                    <div class="customer-order-number">🧾 طلب رقم #${esc(order.id)}</div>
                    <div class="customer-order-date">📅 ${new Date(order.created_at).toLocaleDateString('ar-JO')}</div>
                    <div class="customer-order-date">🏪 ${esc(order.shop_name || '')}</div>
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
    const container = document.getElementById('customer-order-' + orderId);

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
                            onclick="this.parentElement.remove()">حذف</button>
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
    const existing = host.querySelector(`[data-product-id="${productId}"]`);

    if (existing) {
        existing.value = Number(existing.value) + qty;
    } else {
        host.insertAdjacentHTML('beforeend', `
            <div class="edit-order-row" style="margin:10px 0">
                <span>${esc(product.name)}</span>
                <input type="number" min="1" step="1" value="${qty}"
                    data-product-id="${productId}" class="edit-order-qty">
                <button type="button" onclick="this.parentElement.remove()">حذف</button>
            </div>
        `);
    }

    select.value = '';
    qtyInput.value = '1';
}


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

    // إذا حذف الزبون جميع المنتجات، نلغي الطلب
    if (!items.length) {
        if (!confirm('هل تريد إلغاء الطلب بالكامل؟')) return;

        const { data: { user }, error: userError } = await sb.auth.getUser();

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
            alert('لم يتم إلغاء الطلب. تحقق من صلاحيات التعديل أو حالة الطلب.');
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
document.getElementById('wholesaleForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const storeName = document.getElementById('wholesaleStoreName').value.trim();
    const city = document.getElementById('wholesaleCity').value.trim();

    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) {
        alert('يرجى تسجيل الدخول أولاً.');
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
});
'''
const sb = window.supabase.createClient(STORE_CONFIG.SUPABASE_URL, STORE_CONFIG.SUPABASE_PUBLISHABLE_KEY);

let allProducts = [], allCategories = [], cart = {};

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

function finalPrice(p) {
    if (hasWholesalePrice(p)) {
        return Number(p.wholesale_price);
    }

    const price = Number(p.price || 0);
    const discount = Number(p.discount_percent || 0);

    return price * (1 - discount / 100);
}


// تحميل المنتجات وأسعار الجملة للحسابات المعتمدة
async function loadProducts() {
    const { data, error } = await sb
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name');

    const host = document.getElementById('products');

    if (error) {
        host.innerHTML = '<p>تعذر تحميل المنتجات. تأكد من إعداد صلاحيات المنتجات (RLS) ثم حدّث الصفحة.</p>';
        return;
    }

    allProducts = (data || []).map(product => ({
        ...product,
        wholesale_price: null
    }));

    const { data: { user } } = await sb.auth.getUser();

    if (user) {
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
            console.warn('تعذر تحميل أسعار الجملة:', wholesaleError.message);
        }
    }

    renderProducts();
    renderDailyOffers();
    renderCart();
}





    async function loadCategories() {


alert('وصلنا لدالة تحميل الأصناف');

    const host =


 document.getElementById('categories');

    try {
        host.innerHTML = '<p>جارٍ تحميل الأصناف...</p>';

        const { data, error } = await sb
            .from('categories')
            .select('*')
            .order('name');

        if (error) throw error;

        allCategories = data || [];

        const sel = document.getElementById('category');

        sel.innerHTML = '<option value="">كل الأصناف</option>' +
            allCategories.map(c =>
                `<option value="${esc(c.name)}">${esc(c.name)}</option>`
            ).join('');

        renderCategories();

    } catch (error) {
        console.error('Categories Error:', error);

        host.innerHTML = `
            <p style="color:red">
                تعذر تحميل الأصناف: ${esc(error.message)}
            </p>
        `;
    }
}









function renderCategories() {
    const host = document.getElementById('categories');
    const selected = document.getElementById('category').value;

    host.innerHTML = `
        <div class="category-card"
             onclick="selectOffers()"
             style="cursor:pointer">
            <div style="font-size:45px;padding:25px">🔥</div>
            <h3>العروض</h3>
        </div>
    ` + (
        allCategories.length
            ? allCategories.map(c => `
                <div class="category-card ${selected === c.name ? 'active' : ''}"
                     onclick="selectCategory('${esc(c.name).replace(/'/g, '&#39;')}')">
                    ${c.image_url
                        ? `<img src="${esc(c.image_url)}" alt="${esc(c.name)}">`
                        : '<div style="font-size:45px;padding:25px">📦</div>'}
                    <h3>${esc(c.name)}</h3>
                </div>
            `).join('')
            : '<p>لا توجد أصناف حالياً</p>'
    );
}


function selectOffers() {
    document.getElementById('categoriesPage').hidden = true;
    document.getElementById('categoryProductsPage').hidden = false;
    document.getElementById('category').value = '';
    document.getElementById('selectedCategoryTitle').textContent = '🔥 العروض والخصومات';

    const q = document.getElementById('search').value.toLowerCase();

    const offers = allProducts.filter(p =>
        Number(p.discount_percent || 0) > 0 &&
        (p.name + ' ' + (p.description || '')).toLowerCase().includes(q)
    );

    document.getElementById('products').innerHTML = offers.length
        ? offers.map(p => {
            const discount = Number(p.discount_percent || 0);
            const final = finalPrice(p);

            return `
                <article class="product">
                    ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : ''}

                    ${hasWholesalePrice(p) ? `
                        <span style="background:#16833b;color:white;padding:5px 10px;border-radius:8px">
                            🏪 سعر الجملة
                        </span>
                    ` : `
                        <span style="background:#dc2626;color:white;padding:5px 10px;border-radius:8px">
                            🔥 خصم ${discount}%
                        </span>
                    `}

                    <h3>${esc(p.name)}</h3>
                    <p class="muted">${esc(p.description || p.category || '')}</p>

                    <div class="price">
                        ${!hasWholesalePrice(p) ? `
                            <span style="text-decoration:line-through;color:#888">
                                ${money(p.price)} د.أ
                            </span>
                        ` : ''}

                        <div style="color:#16a34a;font-size:22px;font-weight:bold">
                            ${money(final)} د.أ
                        </div>
                    </div>

                    <label class="quantity-label" for="qty-${p.id}">الكمية المطلوبة</label>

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
    renderProducts();

    document.getElementById('categoryProductsPage').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}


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


function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]));
}


function renderProducts() {
    const q = document.getElementById('search').value.toLowerCase();
    const cat = document.getElementById('category').value;

    const list = allProducts.filter(p =>
        (p.name + ' ' + (p.description || '')).toLowerCase().includes(q)
        && (!cat || p.category === cat)
    );

    document.getElementById('products').innerHTML = list.length
        ? list.map(p => {
            const discount = Number(p.discount_percent || 0);
            const final = finalPrice(p);

            return `
            <article class="product">
                ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : ''}

                <h3>${esc(p.name)}</h3>
                <p class="muted">${esc(p.description || p.category || '')}</p>

                <div class="price">
                    ${hasWholesalePrice(p) ? `
                        <span style="background:#16833b;color:white;padding:4px 8px;border-radius:6px;font-size:13px">
                            🏪 سعر الجملة
                        </span>
                        <div style="color:#16a34a;font-size:22px;font-weight:bold">
                            ${money(final)} د.أ
                        </div>
                    ` : discount > 0 ? `
                        <span style="text-decoration:line-through;color:#888;font-size:14px">
                            ${money(p.price)} د.أ
                        </span>
                        <span style="background:#dc2626;color:white;padding:4px 8px;border-radius:6px;font-size:13px;margin:5px">
                            خصم ${discount}%
                        </span>
                        <div style="color:#16a34a;font-size:22px;font-weight:bold">
                            ${money(final)} د.أ
                        </div>
                    ` : `
                        ${money(p.price)} د.أ
                    `}
                </div>

                <label class="quantity-label" for="qty-${p.id}">الكمية المطلوبة</label>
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


function renderDailyOffers() {
    const section = document.getElementById('dailyOffersSection');
    const host = document.getElementById('dailyOffers');

    const offers = allProducts.filter(p =>
        Number(p.discount_percent || 0) > 0
    );

    if (!offers.length) {
        section.hidden = true;
        return;
    }

    section.hidden = false;

    host.innerHTML = offers.map(p => {
        const discount = Number(p.discount_percent || 0);
        const final = finalPrice(p);

        return `
            <article class="product">
                ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}">` : ''}

                ${hasWholesalePrice(p) ? `
                    <span style="display:inline-block;background:#16833b;color:white;padding:5px 10px;border-radius:8px;font-weight:bold">
                        🏪 سعر الجملة
                    </span>
                ` : `
                    <span style="display:inline-block;background:#dc2626;color:white;padding:5px 10px;border-radius:8px;font-weight:bold">
                        🔥 خصم ${discount}%
                    </span>
                `}

                <h3>${esc(p.name)}</h3>
                <p class="muted">${esc(p.description || p.category || '')}</p>

                <div class="price">
                    ${!hasWholesalePrice(p) ? `
                        <span style="text-decoration:line-through;color:#888">
                            ${money(p.price)} د.أ
                        </span>
                    ` : ''}

                    <div style="color:#16a34a;font-size:22px;font-weight:bold">
                        ${money(final)} د.أ
                    </div>
                </div>

                <label class="quantity-label" for="offer-qty-${p.id}">الكمية المطلوبة</label>

                <div class="quantity-control">
                    <button type="button" onclick="changeOfferQty(${p.id}, 1)">+</button>
                    <input class="quantity-input" id="offer-qty-${p.id}" type="number" min="1" step="1" value="1">
                    <button type="button" onclick="changeOfferQty(${p.id}, -1)">−</button>
                </div>

                <button onclick="addOfferToCart(${p.id})">أضف للسلة 🛒</button>
            </article>
        `;
    }).join('');
}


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
    input.value = '1';
    showToast('🔥 تمت إضافة العرض إلى السلة');
}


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

    setTimeout(() => { toast.style.opacity = '0'; }, 4600);
    setTimeout(() => { toast.remove(); }, 5000);
}


function changeProductQty(id, delta) {
    const input = document.getElementById('qty-' + id);
    if (!input) return;

    let qty = Number(input.value) || 1;
    qty += delta;
    if (qty < 1) qty = 1;
    input.value = qty;
}


function changeOfferQty(id, delta) {
    const input = document.getElementById('offer-qty-' + id);
    if (!input) return;

    let qty = Number(input.value) || 1;
    qty += delta;
    if (qty < 1) qty = 1;
    input.value = qty;
}


function addToCart(id) {
    const p = allProducts.find(x => x.id === id);
    if (!p) return;

    const input = document.getElementById('qty-' + id);
    const qty = Number(input?.value);

    if (!Number.isInteger(qty) || qty < 1) {
        alert('أدخل كمية صحيحة لا تقل عن 1.');
        return;
    }

    cart[id] = (cart[id] || 0) + qty;
    saveCart();
    renderCart();
    input.value = '1';
    showToast('✅ تم إضافة السلعة إلى السلة بنجاح 🛒');
}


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


function renderCart() {
    const rows = Object.entries(cart)
        .filter(([id, n]) => Number(n) > 0)
        .map(([id, n]) => {
            const p = allProducts.find(x => x.id === Number(id));
            if (!p) return '';

            const discount = Number(p.discount_percent || 0);
            const final = finalPrice(p);

            return `
                <div class="cartline">
                    <span>${esc(p.name)} × ${n}</span>
                    <span>
                        ${discount > 0 && !hasWholesalePrice(p) ? `
                            <span style="text-decoration:line-through;color:#888">
                                ${money(p.price * n)}
                            </span>
                        ` : ''}
                        <b style="color:#16a34a">${money(final * n)} د.أ</b>
                        <button type="button" onclick="changeQty(${id},-1)">−</button>
                        <button type="button" onclick="changeQty(${id},1)">+</button>
                    </span>
                </div>
            `;
        }).join('');

    document.getElementById('cart').innerHTML =
        rows || '<p class="muted">السلة فارغة.</p>';

    const total = Object.entries(cart).reduce((s, [id, n]) => {
        const p = allProducts.find(x => x.id === Number(id));
        return s + (p ? finalPrice(p) * Number(n) : 0);
    }, 0);

    document.getElementById('total').textContent = money(total);

    const count = Object.entries(cart).reduce((sum, [id, qty]) => {
        const product = allProducts.find(p => p.id === Number(id));
        return sum + (product ? Number(qty) : 0);
    }, 0);

    const badge = document.getElementById('floatingCartCount');
    if (badge) badge.textContent = String(count);

    const bottomBadge = document.getElementById('bottomCartCount');
    if (bottomBadge) bottomBadge.textContent = String(count);
}


// إنشاء صورة الفاتورة
async function downloadInvoice(orderId, customer, items) {
    if (!window.html2canvas) {
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    const subtotal = items.reduce(
        (s, x) => s + Number(x.p.price || 0) * x.qty, 0
    );

    const total = items.reduce(
        (s, x) => s + finalPrice(x.p) * x.qty, 0
    );

    const discount = subtotal - total;

    const invoice = document.createElement('div');
    invoice.dir = 'rtl';
    invoice.style.cssText = `
        width:750px;
        max-width:100%;
        padding:30px;
        background:white;
        color:#10264a;
        font-family:Arial,sans-serif;
        box-sizing:border-box;
    `;

    invoice.innerHTML = `
        <div style="background:linear-gradient(135deg,#061b45,#0b3978);color:white;padding:25px 15px;border-radius:15px;text-align:center;border-bottom:6px solid #ffcc00">
            <div style="font-size:55px">💡⚡</div>
            <h1 style="margin:0;font-size:30px">توزيعات عصام البطاينه</h1>
            <h3 style="color:#ffcc00">للأدوات الكهربائية والإنارة</h3>
            <div style="background:#ffcc00;color:#082b5c;padding:10px;border-radius:30px;font-size:23px;font-weight:bold;display:inline-block">
                📞 0781399164
            </div>
            <p>جودة مضمونة • أسعار منافسة</p>
        </div>

        <h2 style="text-align:center;margin:25px">🧾 فاتورة طلب</h2>

        <div style="background:#eef3ff;padding:22px;border-radius:12px;line-height:2.2;border-right:6px solid #ffcc00;margin-top:20px">
            <h3 style="color:#082b5c;margin-top:0">📋 بيانات الطلب</h3>
            <b>رقم الطلب:</b> ${esc(orderId)}<br>
            <b>تاريخ الطلب:</b> ${new Date().toLocaleDateString('ar-JO')}<br>
            <b>اسم المحل:</b> ${esc(customer.shop_name)}<br>
            <b>اسم المسؤول:</b> ${esc(customer.customer_name)}<br>
            <b>رقم الهاتف:</b> ${esc(customer.phone)}<br>
            <b>العنوان:</b> ${esc(customer.address || 'غير محدد')}
        </div>

        <h3 style="color:#082b5c;margin-top:25px">🛒 تفاصيل المنتجات</h3>

        <table style="width:100%;border-collapse:collapse;margin-top:12px;text-align:center;font-size:14px">
            <thead>
                <tr style="background:#082b5c;color:white">
                    <th style="padding:12px 5px">المنتج</th>
                    <th style="padding:12px 5px">الكمية</th>
                    <th style="padding:12px 5px">السعر الأصلي</th>
                    <th style="padding:12px 5px">الخصم</th>
                    <th style="padding:12px 5px">بعد الخصم</th>
                    <th style="padding:12px 5px">الإجمالي</th>
                </tr>
            </thead>
            <tbody>
                ${items.map((x, i) => `
                    <tr style="background:${i % 2 === 0 ? '#f1f5fb' : '#ffffff'};color:#10264a">
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;font-weight:bold">${esc(x.p.name)}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef">${x.qty}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef">${money(x.p.price)}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;color:#dc2626">${hasWholesalePrice(x.p) ? 'سعر جملة' : Number(x.p.discount_percent || 0) + '%'}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;color:#16833b;font-weight:bold">${money(finalPrice(x.p))}</td>
                        <td style="padding:13px 5px;border-bottom:1px solid #dce4ef;font-weight:bold">${money(finalPrice(x.p) * x.qty)} د.أ</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

        <div style="margin-top:25px;background:#eef3ff;padding:22px;border-radius:12px;line-height:2.2;border-right:6px solid #16833b">
            ${hasWholesalePrice(items[0]?.p) ? '' : `المجموع قبل الخصم: ${money(subtotal)} د.أ<br>قيمة الخصم: ${money(discount)} د.أ`}
            <h2 style="color:#16833b;margin-bottom:0">المجموع النهائي: ${money(total)} د.أ</h2>
        </div>

        <h2 style="text-align:center;color:#082b5c;margin-top:30px">شكراً لثقتكم بنا ❤️</h2>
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
        const canvas = await html2canvas(invoice, {
            scale: 2,
            backgroundColor: '#ffffff',
            useCORS: true
        });

        const imageURL = canvas.toDataURL('image/png');

        const image = document.createElement('img');
        image.src = imageURL;
        image.alt = 'فاتورة الطلب';
        image.style.cssText = 'width:100%;max-width:750px;height:auto;border-radius:8px;display:block;margin:auto';

        invoice.replaceWith(image);

        const saveButton = document.createElement('button');
        saveButton.type = 'button';
        saveButton.textContent = '📥 حفظ صورة الفاتورة';
        saveButton.style.cssText = 'background:#16833b;color:white;padding:14px 25px;border:0;border-radius:10px;font-size:17px;font-weight:bold;margin:15px auto;display:block;cursor:pointer';

        saveButton.onclick = () => {
            const link = document.createElement('a');
            link.href = imageURL;
            link.download = `invoice-${orderId}.png`;
            link.click();
        };

        preview.appendChild(saveButton);
        preview.scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        console.error(error);
        preview.innerHTML += '<p style="color:red">تعذر إنشاء صورة الفاتورة. حاول تحديث الصفحة.</p>';
    }
}


// البحث والتصنيف
document.getElementById('search').addEventListener('input', renderProducts);
document.getElementById('category').addEventListener('change', renderProducts);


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

    const { data: orderId, error } = await sb.rpc('submit_store_order', {
        p_shop_name: f.get('shop_name'),
        p_customer_name: f.get('customer_name'),
        p_phone: f.get('phone'),
        p_address: f.get('address') || '',
        p_notes: f.get('notes') || '',
        p_items: rpcItems
    });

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
        await downloadInvoice(orderId, customer, items);
    } catch (invoiceError) {
        console.error('Invoice error:', invoiceError);
        alert('تم إرسال الطلب، لكن تعذر تنزيل الفاتورة. يرجى المحاولة مرة أخرى.');
    }

    cart = {};
    saveCart();
    renderCart();
    e.target.reset();

    msg.innerHTML = `
        <div style="background:#e8f8ee;color:#16763b;padding:16px;border-radius:12px;text-align:center;font-weight:800;font-size:17px;margin-top:12px">
            ✅ تم إرسال طلبك بنجاح!
            <br>
            <small style="font-size:14px;font-weight:600">
                رقم طلبك: ${orderId}
                <br>
                شكراً لثقتك بنا ❤️
            </small>
        </div>
    `;

    setTimeout(() => {
        msg.innerHTML = '';
    }, 5000);
});


// تحميل البيانات عند فتح الموقع




async function initializeStore() {
    console.log('بدأ تشغيل المتجر');

    try {
        console.log('بدأ تحميل الأصناف');
        await loadCategories();
        console.log('انتهى تحميل الأصناف');

        console.log('بدأ تحميل المنتجات');
        await loadProducts();
        console.log('انتهى تحميل المنتجات');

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



/* ===== حسابي - تسجيل الدخول وإنشاء الحساب ===== */

const accountLogin = document.getElementById('accountLogin');
const accountSignup = document.getElementById('accountSignup');
const accountProfile = document.getElementById('accountProfile');
const accountMessage = document.getElementById('accountMessage');

document.getElementById('showSignup').onclick = () => {
    accountLogin.hidden = true;
    accountSignup.hidden = false;
    accountMessage.textContent = '';
};

document.getElementById('showLogin').onclick = () => {
    accountSignup.hidden = true;
    accountLogin.hidden = false;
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
        accountMessage.textContent = 'تعذر إنشاء الحساب: ' + error.message;
        return;
    }

    accountMessage.textContent =
        'تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب إذا طُلب منك ذلك.';
});


// تسجيل الدخول: إعادة تحميل المنتجات بعد نجاح الدخول
document.getElementById('customerLoginForm').addEventListener('submit', async e => {
    e.preventDefault();

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    accountMessage.textContent = 'جارٍ تسجيل الدخول...';

    const { error } = await sb.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        accountMessage.textContent = 'تعذر تسجيل الدخول: ' + error.message;
        return;
    }

    // هذا السطران يحدّثان المنتجات ويحمّلان أسعار الجملة بعد تسجيل الدخول
    await loadProducts();
    await loadCustomerProfile();
});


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
        accountMessage.textContent = 'تعذر تحميل بيانات الحساب: ' + error.message;
        return;
    }

    accountLogin.hidden = true;
    accountSignup.hidden = true;
    accountProfile.hidden = false;

    document.getElementById('profileNameInput').value = data.full_name || '';
    document.getElementById('profileEmail').textContent =
        'البريد الإلكتروني: ' + (user.email || '');

    document.getElementById('profilePhoneInput').value = data.phone || '';

    const wholesaleForm = document.getElementById('wholesaleForm');
    const wholesaleStatus = document.getElementById('wholesaleStatus');

    document.getElementById('wholesaleStoreName').value = data.store_name || '';
    document.getElementById('wholesaleCity').value = data.city || '';

    if (data.merchant_status === 'approved') {
        wholesaleStatus.textContent = '✅ تمت الموافقة على حسابك كتاجر جملة.';
        wholesaleForm.hidden = true;
    } else if (data.merchant_status === 'pending') {
        wholesaleStatus.textContent = '⏳ طلبك قيد المراجعة، بانتظار موافقة الإدارة.';
        wholesaleForm.hidden = true;
    } else if (data.merchant_status === 'rejected') {
        wholesaleStatus.textContent = '❌ تم رفض الطلب. يمكنك تعديل البيانات وإعادة التقديم.';
        wholesaleForm.hidden = false;
    } else {
        wholesaleStatus.textContent = 'يمكنك التقديم للحصول على أسعار الجملة.';
        wholesaleForm.hidden = false;
    }

    await loadCustomerOrders();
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
            @media(max-width:480px) {
                .customer-order { padding: 11px; }
                .customer-order-table { font-size: 12px; }
                .customer-order-table th,
                .customer-order-table td { padding: 8px 3px; }
                .customer-order-total { font-size: 16px; }
            }
        `;

        document.head.appendChild(style);
    }

    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) {
        container.innerHTML = '<p>يرجى تسجيل الدخول لعرض طلباتك.</p>';
        return;
    }

    const { data: orders, error } = await sb
        .from('orders')
        .select('id, shop_name, total, status, created_at, order_items(product_id, product_name, quantity, price, subtotal)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

    if (error) {
        container.innerHTML = '<p>تعذر تحميل الطلبات: ' + esc(error.message) + '</p>';
        return;
    }

    if (!orders || orders.length === 0) {
        container.innerHTML = '<p class="muted">لا توجد طلبات سابقة حتى الآن.</p>';
        return;
    }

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
                    <div class="customer-order-number">🧾 طلب رقم #${esc(order.id)}</div>
                    <div class="customer-order-date">📅 ${new Date(order.created_at).toLocaleDateString('ar-JO')}</div>
                    <div class="customer-order-date">🏪 ${esc(order.shop_name || '')}</div>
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
    const container = document.getElementById('customer-order-' + orderId);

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
                            onclick="this.parentElement.remove()">حذف</button>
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
    const existing = host.querySelector(`[data-product-id="${productId}"]`);

    if (existing) {
        existing.value = Number(existing.value) + qty;
    } else {
        host.insertAdjacentHTML('beforeend', `
            <div class="edit-order-row" style="margin:10px 0">
                <span>${esc(product.name)}</span>
                <input type="number" min="1" step="1" value="${qty}"
                    data-product-id="${productId}" class="edit-order-qty">
                <button type="button" onclick="this.parentElement.remove()">حذف</button>
            </div>
        `);
    }

    select.value = '';
    qtyInput.value = '1';
}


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

    // إذا حذف الزبون جميع المنتجات، نلغي الطلب
    if (!items.length) {
        if (!confirm('هل تريد إلغاء الطلب بالكامل؟')) return;

        const { data: { user }, error: userError } = await sb.auth.getUser();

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
            alert('لم يتم إلغاء الطلب. تحقق من صلاحيات التعديل أو حالة الطلب.');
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
document.getElementById('wholesaleForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const storeName = document.getElementById('wholesaleStoreName').value.trim();
    const city = document.getElementById('wholesaleCity').value.trim();

    const { data: { user }, error: userError } = await sb.auth.getUser();

    if (userError || !user) {
        alert('يرجى تسجيل الدخول أولاً.');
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
});
'''
