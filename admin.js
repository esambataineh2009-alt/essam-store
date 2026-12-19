
const sb = window.supabase.createClient(
    STORE_CONFIG.SUPABASE_URL,
    STORE_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

const money = n => Number(n || 0).toFixed(2);

const loginPanel = document.getElementById('loginPanel');
const dash = document.getElementById('dashboard');


// ==============================
// تسجيل الدخول والجلسة
// ==============================

const ADMIN_EMAIL = 'esambataineh2002@gmail.com';

async function checkSession() {
    const { data: { session }, error } = await sb.auth.getSession();

    if (error) {
        loginPanel.hidden = false;
        dash.hidden = true;
        document.getElementById('loginMsg').textContent = 'تعذر التحقق من الجلسة: ' + error.message;
        return;
    }

    // السماح فقط بحساب المدير المحدد
    if (session && (session.user?.email || '').trim().toLowerCase() !== ADMIN_EMAIL) {
        await sb.auth.signOut();
        loginPanel.hidden = false;
        dash.hidden = true;
        document.getElementById('loginMsg').textContent = 'هذا الحساب غير مخوّل لدخول لوحة الإدارة.';
        return;
    }

    if (session) {
        loginPanel.hidden = true;
        dash.hidden = false;
        await loadAll();
    } else {
        loginPanel.hidden = false;
        dash.hidden = true;
    }
}

document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();

    const f = new FormData(e.target);
    const enteredEmail = String(f.get('email') || '').trim().toLowerCase();

    if (enteredEmail !== ADMIN_EMAIL) {
        document.getElementById('loginMsg').textContent = 'الدخول مسموح لحساب المدير فقط.';
        return;
    }

    const { error } = await sb.auth.signInWithPassword({
        email: enteredEmail,
        password: f.get('password')
    });

    document.getElementById('loginMsg').textContent =
        error ? error.message : 'تم الدخول';

    if (!error) {
        await checkSession();
    }
});

document.getElementById('logout').addEventListener('click', async () => {
    await sb.auth.signOut();
    await checkSession();
});

document.getElementById('refresh').addEventListener('click', loadAll);


// ==============================
// تحميل بيانات لوحة الإدارة
// ==============================

async function loadAll() {
    await Promise.all([
        loadOrders(),
        loadSpecialOrders(),
        loadProducts(),
        loadCategoriesAdmin(),
        loadWholesaleRequests(),
        loadDiscountCampaigns()
    ]);
}


// ==============================
// إدارة الطلبات
// ==============================

async function loadOrders() {
    const host = document.getElementById('orders');
    host.textContent = 'جارٍ تحميل الطلبات…';

    const { data, error } = await sb
        .from('orders')


        .select('*,order_items(*,products(image_url))')



        .order('created_at', { ascending: false });

    if (error) {
        host.textContent = 'تعذر تحميل الطلبات: ' + error.message;
        return;
    }

    const selectedStatus = document.getElementById('orderStatusFilter')?.value || 'all';
    const filteredOrders = (data || []).filter(o => selectedStatus === 'all' || o.status === selectedStatus);

    host.innerHTML = filteredOrders.length
        ? filteredOrders.map(o => {
            const labels = {
                new: 'جديد',
                processing: 'قيد التجهيز',
                completed: 'مكتمل',
                cancelled: 'ملغي'
            };

            const statusClass = labels[o.status] ? o.status : 'unknown';
            const statusLabel = labels[o.status] || esc(o.status);

            return `
                <article class="order">
                    <div class="admin-head">
                        <h3>طلب #${o.id} — ${esc(o.shop_name)}</h3>
                        <span class="status status-${statusClass}">
                            ${statusLabel}
                        </span>
                    </div>

                    <p>
                        الاسم: ${esc(o.customer_name)}
                        | الهاتف: ${esc(o.phone)}
                        | العنوان: ${esc(o.address || '—')}
                    </p>

                    <p>
                        التاريخ:
                        ${new Date(o.created_at).toLocaleString('ar-JO')}
                    </p>





                <div class="order-items">
    ${(o.order_items || []).map(i => `
        <div style="display:flex;align-items:center;gap:10px;margin:10px 0;padding:8px;border:1px solid #ddd;border-radius:10px;">
            <img
                src="${esc(i.products?.image_url || '')}"
                alt="${esc(i.product_name)}"
                style="width:80px;height:80px;object-fit:contain;border-radius:8px;background:#fff;"
            >
            <div>
                <b>${esc(i.product_name)}</b>
                <div>الكمية: ${i.quantity}</div>
                <div>سعر الوحدة بعد الخصم: <b>${money(i.price)} د.أ</b></div>
                <div>الإجمالي بعد الخصم: <b>${money(i.subtotal)} د.أ</b></div>
            </div>
        </div>
    `).join('')}
</div>





                    <p><b>المجموع النهائي بعد الخصومات: ${money(o.total)} د.أ</b></p>



<div style="display:flex;gap:10px;margin:15px 0;flex-wrap:wrap;">
    <a href="https://wa.me/${String(o.phone || '').replace(/\\D/g,'').replace(/^0/,'962')}?text=${encodeURIComponent('مرحباً ' + (o.customer_name || '') + '، بخصوص طلبك رقم #' + o.id + ' من توزيعات عصام البطاينه. حالة الطلب: ' + (labels[o.status] || o.status))}" target="_blank" rel="noopener" style="display:inline-block;background:#16a34a;color:white;padding:10px 15px;border:0;border-radius:8px;text-decoration:none;font-weight:bold;">💬 تواصل واتساب</a>
    <button onclick="printInvoice(${o.id})"
        style="background:#0d3b78;color:white;padding:10px 15px;border:0;border-radius:8px;cursor:pointer;">
        🖨️ طباعة الفاتورة
    </button>

    <button onclick="deleteOrder(${o.id})"
        style="background:#dc2626;color:white;padding:10px 15px;border:0;border-radius:8px;cursor:pointer;">
        🗑️ حذف الفاتورة
    </button>
</div>


                    <label>حالة الطلب</label>

                    <select onchange="updateStatus(${o.id},this.value)">
                        <option value="new" ${o.status === 'new' ? 'selected' : ''}>جديد</option>
                        <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>قيد التجهيز</option>
                        <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>مكتمل</option>
                        <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>ملغي</option>
                    </select>
                </article>
            `;
        }).join('')
        : (selectedStatus === 'all' ? 'لا توجد طلبات حتى الآن.' : 'لا توجد طلبات بهذه الحالة.');
}

async function updateStatus(id, status) {
    const { error } = await sb
        .from('orders')
        .update({ status })
        .eq('id', id);

    if (error) {
        alert('تعذر تغيير الحالة: ' + error.message);
    } else {
        await loadOrders();
    }
}


// ==============================
// تجهيز الصور قبل الرفع لتقليل استهلاك نقل البيانات
// ==============================

async function prepareImageForUpload(file, maxDimension = 1600, quality = 0.78) {
    // نحافظ على الصور المتحركة وملفات SVG كما هي.
    if (!file || file.type === 'image/gif' || file.type === 'image/svg+xml') {
        return file;
    }

    if (!file.type.startsWith('image/')) return file;

    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            bitmap.close?.();
            return file;
        }

        ctx.drawImage(bitmap, 0, 0, width, height);
        bitmap.close?.();

        const compressed = await new Promise(resolve =>
            canvas.toBlob(resolve, 'image/webp', quality)
        );

        // إذا المتصفح ما دعم WebP، نرفع الملف الأصلي.
        if (!compressed || compressed.type !== 'image/webp') return file;

        // لا نستبدل الصورة إذا صار الملف الجديد أكبر.
        if (compressed.size >= file.size) return file;

        const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
        return new File([compressed], baseName + '.webp', {
            type: 'image/webp',
            lastModified: Date.now()
        });
    } catch (error) {
        console.warn('تعذر ضغط الصورة، سيتم رفع الأصلية:', error);
        return file;
    }
}

function getImageUploadDetails(file, prefix = '') {
    const isWebp = file.type === 'image/webp';
    const originalExt = (file.name.split('.').pop() || 'jpg')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '') || 'jpg';
    const ext = isWebp ? 'webp' : originalExt;
    const path = `${prefix}${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    return {
        path,
        contentType: file.type || 'application/octet-stream'
    };
}

const IMAGE_CACHE_SECONDS = '31536000';

// ضغط الصور القديمة على دفعات آمنة
let legacyImageBusy = false;

function getManagedStoragePath(imageUrl) {
    try {
        const url = new URL(imageUrl);
        if (url.origin !== new URL(STORE_CONFIG.SUPABASE_URL).origin) return null;
        const prefix = '/storage/v1/object/public/product-images/';
        if (!url.pathname.startsWith(prefix)) return null;
        const path = decodeURIComponent(url.pathname.slice(prefix.length));
        return path && !path.includes('..') ? path : null;
    } catch { return null; }
}

async function compressLegacyImage(item) {
    const row = item.row, table = item.table;
    const oldPath = getManagedStoragePath(row.image_url);
    if (!oldPath) return 'skip';
    const ext = oldPath.split('.').pop().toLowerCase();
    if (['webp','gif','svg'].includes(ext)) return 'skip';

    const response = await fetch(row.image_url, { mode: 'cors', cache: 'no-store' });
    if (!response.ok) throw new Error('تعذر تنزيل الصورة');
    const original = await response.blob();
    if (!original.type.startsWith('image/')) return 'skip';

    const bitmap = await createImageBitmap(original);
    const max = table === 'products' ? 1600 : 1000;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) { bitmap.close?.(); throw new Error('Canvas غير متاح'); }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();

    const compressed = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.76));
    if (!compressed || compressed.type !== 'image/webp') throw new Error('تعذر تحويل الصورة');
    if (compressed.size >= original.size) return 'skip';

    const newPath = 'optimized/legacy-' + table + '-' + row.id + '-' +
        Date.now() + '-' + Math.random().toString(36).slice(2) + '.webp';
    const upload = await sb.storage.from('product-images').upload(newPath, compressed, {
        cacheControl: IMAGE_CACHE_SECONDS, upsert: false, contentType: 'image/webp'
    });
    if (upload.error) throw upload.error;

    const newUrl = sb.storage.from('product-images').getPublicUrl(newPath).data.publicUrl;
    const update = await sb.from(table).update({ image_url: newUrl })
        .eq('id', row.id).eq('image_url', row.image_url).select('id');
    if (update.error || !update.data?.length) {
        throw update.error || new Error('تغير سجل الصورة؛ لم نعدّل الرابط');
    }
    return 'done:' + (original.size - compressed.size);
}

async function processLegacyImagesBatch() {
    if (legacyImageBusy) return;
    const button = document.getElementById('legacyImagesRun');
    const status = document.getElementById('legacyImagesStatus');
    legacyImageBusy = true;
    button.disabled = true;
    let done = 0, skipped = 0, failed = 0, saved = 0;
    try {
        const results = await Promise.all([
            sb.from('products').select('id,name,image_url').not('image_url','is',null).order('id'),
            sb.from('categories').select('id,name,image_url').not('image_url','is',null).order('id')
        ]);
        if (results[0].error) throw results[0].error;
        if (results[1].error) throw results[1].error;
        const items = [
            ...(results[0].data || []).map(row => ({table:'products',row})),
            ...(results[1].data || []).map(row => ({table:'categories',row}))
        ].filter(item => {
            const path = getManagedStoragePath(item.row.image_url);
            if (!path) return false;
            return !['webp','gif','svg'].includes(path.split('.').pop().toLowerCase());
        }).slice(0,10);

        if (!items.length) {
            status.textContent = 'ما في صور قديمة مؤهلة للضغط.';
            return;
        }
        for (let i=0; i<items.length; i++) {
            status.textContent = 'معالجة الصورة ' + (i+1) + ' من ' + items.length + ': ' + items[i].row.name;
            try {
                const result = await compressLegacyImage(items[i]);
                if (result === 'skip') skipped++;
                else { done++; saved += Number(result.split(':')[1] || 0); }
            } catch (error) {
                failed++;
                console.error('Image compression failed', error);
            }
        }
        status.textContent = 'انتهت الدفعة: ضغطنا ' + done + ' صور، تخطّينا ' + skipped +
            '، وفشل ' + failed + '. التوفير التقريبي ' + (saved/1048576).toFixed(2) +
            ' MB. اضغط الزر مرة ثانية للدفعة التالية.';
    } catch (error) {
        status.textContent = 'تعذر تنفيذ الدفعة: ' + (error.message || error);
    } finally {
        legacyImageBusy = false;
        button.disabled = false;
    }
}

// ==============================
// إضافة المنتجات
// ==============================

const imageInput = document.getElementById('productImage');

imageInput.addEventListener('change', () => {
    const file = imageInput.files?.[0];
    const preview = document.getElementById('imagePreview');

    if (!file) {
        preview.innerHTML = '';
        return;
    }

    if (!file.type.startsWith('image/')) {
        alert('اختَر ملف صورة فقط');
        imageInput.value = '';
        preview.innerHTML = '';
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert('حجم الصورة يجب ألا يتجاوز 5 ميغابايت');
        imageInput.value = '';
        preview.innerHTML = '';
        return;
    }

    preview.innerHTML = `
        <img
            src="${URL.createObjectURL(file)}"
            alt="معاينة الصورة"
            style="max-width:180px;max-height:180px;border-radius:10px;object-fit:contain"
        >
    `;
});

document.getElementById('productForm').addEventListener('submit', async e => {
    e.preventDefault();

    const f = new FormData(e.target);
    const msg = document.getElementById('productMsg');
    const file = imageInput.files?.[0];

    msg.textContent = 'جارٍ إضافة المنتج…';

    let imageUrl = f.get('image_url') || null;

    if (file) {
        msg.textContent = 'جارٍ ضغط الصورة ورفعها…';
        const optimizedFile = await prepareImageForUpload(file, 1600, 0.78);
        const upload = getImageUploadDetails(optimizedFile);

        const { error: uploadError } = await sb.storage
            .from('product-images')
            .upload(upload.path, optimizedFile, {
                cacheControl: IMAGE_CACHE_SECONDS,
                upsert: false,
                contentType: upload.contentType
            });

        if (uploadError) {
            msg.textContent = 'تعذر رفع الصورة: ' + uploadError.message +
                ' (تأكد من إعداد Storage)';
            return;
        }

        imageUrl = sb.storage
            .from('product-images')
            .getPublicUrl(upload.path).data.publicUrl;
    }

    const payload = {
        name: f.get('name'),
        price: Number(f.get('price')),
        stock: Number(f.get('stock') || 0),
        category: f.get('category') || null,
        image_url: imageUrl,
        description: f.get('description') || null,
        is_active: true
    };

    const { error } = await sb
        .from('products')
        .insert(payload);

    msg.textContent = error
        ? 'تعذر الإضافة: ' + error.message
        : 'تمت إضافة المنتج';

    if (!error) {
        e.target.reset();
        document.getElementById('imagePreview').innerHTML = '';
        await loadProducts();
    }
});


// ==============================
// عرض المنتجات وأسعار الجملة
// ==============================

let adminProductsCache = [];
let adminWholesalePrices = new Map();

function renderAdminProducts() {
    const host = document.getElementById('adminProducts');
    const search = (document.getElementById('adminProductSearch')?.value || '').trim().toLocaleLowerCase('ar');
    const filtered = adminProductsCache.filter(p => {
        const name = String(p.name || '').toLocaleLowerCase('ar');
        const category = String(p.category || '').toLocaleLowerCase('ar');
        return name.includes(search) || category.includes(search) || String(p.id).includes(search);
    });

    const count = document.getElementById('adminProductSearchCount');
    if (count) count.textContent = search
        ? `نتائج البحث: ${filtered.length} من ${adminProductsCache.length} منتج`
        : `عدد المنتجات: ${adminProductsCache.length}`;

    host.innerHTML = filtered.map(p => `
        <div class="cartline admin-product-card" style="margin-bottom:15px;padding:14px">
            <div class="admin-product-heading">
                <img class="admin-product-thumb" src="${esc(p.image_url || '')}" alt="${esc(p.name)}"
                     loading="lazy" onerror="this.onerror=null;this.src='';this.style.display='none';this.nextElementSibling.style.display='grid'">
                <div class="admin-product-no-image" style="display:${p.image_url ? 'none' : 'grid'}">📦</div>
                <div class="admin-product-title">
                    <h3>${esc(p.name)}</h3>
                    <small>رقم الصنف: ${esc(p.id)} ${p.category ? ' • ' + esc(p.category) : ''}</small>
                </div>
            </div>

            <label>السعر الأصلي (د.أ)</label>
            <input type="number" id="price-${p.id}" value="${p.price}" min="0" step="0.01">

            <label>سعر الجملة (د.أ)</label>
            <input type="number" id="wholesale-${p.id}" value="${adminWholesalePrices.get(Number(p.id)) ?? ''}" min="0" step="0.01" placeholder="أدخل سعر الجملة">

            <label>نسبة الخصم (%)</label>
            <input type="number" id="discount-${p.id}" value="${p.discount_percent || 0}" min="0" max="100" step="1">

            <p id="final-${p.id}">
                السعر بعد الخصم:
                ${money(p.price * (1 - (p.discount_percent || 0) / 100))}
                د.أ
            </p>

            <div style="margin:14px 0;padding:13px;border:1px solid #e0b83e;border-radius:12px;background:#fffdf3">
                <strong style="display:block;color:#082b5c;margin-bottom:8px">🔥 عرض مؤقت بموعد انتهاء</strong>
                <label>نسبة خصم العرض (%)</label>
                <input type="number" id="offer-percent-${p.id}" value="${p.offer_discount_percent || 0}" min="0" max="100" step="1" placeholder="مثلاً 15">
                <label>بداية العرض</label>
                <input type="datetime-local" id="offer-start-${p.id}" value="${p.offer_start_at ? new Date(new Date(p.offer_start_at).getTime()-new Date(p.offer_start_at).getTimezoneOffset()*60000).toISOString().slice(0,16) : ''}">
                <label>نهاية العرض</label>
                <input type="datetime-local" id="offer-end-${p.id}" value="${p.offer_end_at ? new Date(new Date(p.offer_end_at).getTime()-new Date(p.offer_end_at).getTimezoneOffset()*60000).toISOString().slice(0,16) : ''}">
                <button type="button" class="small-btn" onclick="saveTimedOffer(${p.id})">حفظ العرض المؤقت</button>
                <button type="button" class="small-btn" onclick="clearTimedOffer(${p.id})">إيقاف / حذف العرض</button>
            </div>
            <button class="small-btn" onclick="saveProductPrice(${p.id})">حفظ السعر والخصم</button>
            <button class="small-btn" onclick="toggleProduct(${p.id},${!p.is_active})">${p.is_active ? 'إخفاء' : 'إظهار'}</button>
            <button class="small-btn" onclick="deleteProduct(${p.id})">حذف</button>
        </div>
    `).join('') || '<p class="admin-no-products">ما لقينا منتجات مطابقة للبحث.</p>';
}

document.getElementById('adminProductSearch')?.addEventListener('input', renderAdminProducts);

async function loadProducts() {
    const host = document.getElementById('adminProducts');

    const { data, error } = await sb
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        host.textContent = 'تعذر تحميل المنتجات: ' + error.message;
        return;
    }

    const { data: wholesalePrices, error: wholesaleError } = await sb
        .from('product_wholesale_prices')
        .select('product_id, wholesale_price');

    if (wholesaleError) {
        host.textContent = 'تعذر تحميل أسعار الجملة: ' + wholesaleError.message;
        return;
    }

    adminProductsCache = data || [];
    adminWholesalePrices = new Map(
        (wholesalePrices || []).map(item => [
            Number(item.product_id),
            item.wholesale_price
        ])
    );
    renderAdminProducts();
}


// ==============================
// حفظ أسعار التجزئة والجملة
// ==============================

async function saveProductPrice(id) {
    const price = Number(document.getElementById(`price-${id}`).value);
    const discount = Number(document.getElementById(`discount-${id}`).value);
    const wholesaleInput = document.getElementById(`wholesale-${id}`).value.trim();

    if (!Number.isFinite(price) || price < 0) {
        alert('أدخل سعراً صحيحاً');
        return;
    }

    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
        alert('الخصم يجب أن يكون بين 0 و100');
        return;
    }

    let wholesalePrice = null;

    if (wholesaleInput !== '') {
        wholesalePrice = Number(wholesaleInput);

        if (!Number.isFinite(wholesalePrice) || wholesalePrice < 0) {
            alert('أدخل سعر جملة صحيحاً');
            return;
        }
    }

    const { error } = await sb
        .from('products')
        .update({
            price: price,
            discount_percent: discount
        })
        .eq('id', id);

    if (error) {
        alert('تعذر حفظ السعر والخصم: ' + error.message);
        return;
    }

    let wholesaleError = null;

    if (wholesalePrice === null) {
        const result = await sb
            .from('product_wholesale_prices')
            .delete()
            .eq('product_id', id);

        wholesaleError = result.error;
    } else {
        const result = await sb
            .from('product_wholesale_prices')
            .upsert({
                product_id: id,
                wholesale_price: wholesalePrice
            }, {
                onConflict: 'product_id'
            });

        wholesaleError = result.error;
    }

    if (wholesaleError) {
        alert('تم حفظ سعر التجزئة، لكن تعذر حفظ سعر الجملة: ' + wholesaleError.message);
        return;
    }

    alert('تم حفظ الأسعار والخصم بنجاح ❤️');
    await loadProducts();
}


// ==============================
// إدارة العروض المؤقتة
// ==============================

async function saveTimedOffer(id) {
    const percent = Number(document.getElementById(`offer-percent-${id}`).value);
    const startValue = document.getElementById(`offer-start-${id}`).value;
    const endValue = document.getElementById(`offer-end-${id}`).value;

    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) {
        alert('أدخل نسبة خصم للعرض بين 1 و100%.');
        return;
    }
    if (!startValue || !endValue) {
        alert('حدد تاريخ ووقت بداية العرض ونهايته.');
        return;
    }
    const start = new Date(startValue);
    const end = new Date(endValue);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        alert('تأكد أن نهاية العرض بعد بداية العرض.');
        return;
    }

    const { error } = await sb.from('products').update({
        offer_discount_percent: percent,
        offer_start_at: start.toISOString(),
        offer_end_at: end.toISOString()
    }).eq('id', id);

    if (error) {
        alert('تعذر حفظ العرض. تأكد أولاً من تشغيل تحديث قاعدة البيانات اليومي. ' + error.message);
        return;
    }
    alert('تم حفظ العرض المؤقت بنجاح. سيظهر تلقائياً خلال الفترة المحددة وينتهي وحده ❤️');
    await loadProducts();
}

async function clearTimedOffer(id) {
    if (!confirm('هل تريد إيقاف العرض المؤقت لهذا المنتج؟')) return;
    const { error } = await sb.from('products').update({
        offer_discount_percent: 0,
        offer_start_at: null,
        offer_end_at: null
    }).eq('id', id);
    if (error) {
        alert('تعذر إيقاف العرض: ' + error.message);
        return;
    }
    alert('تم إيقاف العرض المؤقت.');
    await loadProducts();
}


// ==============================
// إظهار وإخفاء وحذف المنتجات
// ==============================

async function toggleProduct(id, is_active) {
    const { error } = await sb
        .from('products')
        .update({ is_active })
        .eq('id', id);

    if (error) {
        alert(error.message);
    } else {
        await loadProducts();
    }
}

async function deleteProduct(id) {
    if (!confirm('هل أنت متأكد من حذف هذا المنتج نهائياً؟')) return;

    const { data, error } = await sb
        .from('products')
        .delete()
        .eq('id', id)
        .select();

    if (error) {
        alert('فشل حذف المنتج: ' + error.message);
        return;
    }

    if (!data || data.length === 0) {
        alert('لم يتم حذف المنتج. قد لا تملك صلاحية الحذف.');
        return;
    }

    alert('تم حذف المنتج بنجاح');
    await loadProducts();
}


// ==============================
// إدارة صور الأصناف
// ==============================

const categoryImageInput = document.getElementById('categoryImage');

categoryImageInput.addEventListener('change', () => {
    const file = categoryImageInput.files?.[0];
    const preview = document.getElementById('categoryImagePreview');

    if (!file) {
        preview.innerHTML = '';
        return;
    }

    if (!file.type.startsWith('image/')) {
        alert('اختَر ملف صورة فقط');
        categoryImageInput.value = '';
        preview.innerHTML = '';
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert('حجم الصورة يجب ألا يتجاوز 5 ميغابايت');
        categoryImageInput.value = '';
        preview.innerHTML = '';
        return;
    }

    preview.innerHTML = `
        <img
            src="${URL.createObjectURL(file)}"
            style="max-width:180px;max-height:150px;object-fit:contain;border-radius:10px"
        >
    `;
});


// ==============================
// تحميل الأصناف
// ==============================

async function loadCategoriesAdmin() {
    const host = document.getElementById('adminCategories');
    const select = document.getElementById('productCategory');

    const { data, error } = await sb
        .from('categories')
        .select('*')
        .order('name');

    if (error) {
        host.textContent = 'تعذر تحميل الأصناف: ' + error.message;
        return;
    }

    const categories = data || [];

    if (select) {
        const oldValue = select.value;

        select.innerHTML = `
            <option value="">اختر تصنيف المنتج</option>
            ${categories.map(c => `
                <option value="${esc(c.name)}">
                    ${esc(c.name)}
                </option>
            `).join('')}
        `;

        if (categories.some(c => c.name === oldValue)) {
            select.value = oldValue;
        }
    }

    host.innerHTML = categories.map(c => `
        <div class="cartline">
            <span>
                ${c.image_url
                    ? `<img src="${esc(c.image_url)}" style="width:55px;height:45px;object-fit:contain;vertical-align:middle">`
                    : '📦'}
                ${esc(c.name)}
            </span>

            <span>
                <button class="small-btn" onclick="changeCategoryImage(${c.id})">
                    تغيير الصورة
                </button>

                <button class="small-btn" onclick="editCategory(${c.id})">
                    تعديل الاسم
                </button>

                <button class="small-btn" onclick="deleteCategory(${c.id})">
                    حذف
                </button>
            </span>
        </div>
    `).join('') || 'لا توجد أصناف حالياً.';
}


// ==============================
// إضافة صنف جديد
// ==============================

document.getElementById('categoryForm').addEventListener('submit', async e => {
    e.preventDefault();

    const name = document.getElementById('categoryName').value.trim();
    const file = categoryImageInput.files?.[0];
    const msg = document.getElementById('categoryMsg');

    if (!name) return;

    msg.textContent = 'جارٍ إضافة الصنف...';

    let imageUrl = null;

    if (file) {
        msg.textContent = 'جارٍ ضغط صورة التصنيف ورفعها…';
        const optimizedFile = await prepareImageForUpload(file, 1000, 0.78);
        const upload = getImageUploadDetails(optimizedFile, 'categories/');

        const { error: uploadError } = await sb.storage
            .from('product-images')
            .upload(upload.path, optimizedFile, {
                cacheControl: IMAGE_CACHE_SECONDS,
                upsert: false,
                contentType: upload.contentType
            });

        if (uploadError) {
            msg.textContent = 'تعذر رفع الصورة: ' + uploadError.message;
            return;
        }

        imageUrl = sb.storage
            .from('product-images')
            .getPublicUrl(upload.path).data.publicUrl;
    }

    const { error } = await sb.from('categories').insert({
        name,
        image_url: imageUrl
    });

    if (error) {
        msg.textContent = 'تعذرت إضافة الصنف: ' + error.message;
        return;
    }

    msg.textContent = 'تمت إضافة الصنف بنجاح';

    e.target.reset();
    document.getElementById('categoryImagePreview').innerHTML = '';

    await loadCategoriesAdmin();
});


// ==============================
// تعديل اسم الصنف
// ==============================

async function editCategory(id) {
    const { data, error } = await sb
        .from('categories')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !data) {
        alert('تعذر تحميل بيانات الصنف');
        return;
    }

    const newName = prompt('اكتب اسم الصنف الجديد:', data.name);

    if (newName === null || !newName.trim()) return;

    const { error: updateError } = await sb
        .from('categories')
        .update({ name: newName.trim() })
        .eq('id', id);

    if (updateError) {
        alert('تعذر تعديل الصنف: ' + updateError.message);
        return;
    }

    alert('تم تعديل اسم الصنف');
    await loadCategoriesAdmin();
}


// ==============================
// تغيير صورة الصنف
// ==============================

async function changeCategoryImage(id) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.onchange = async () => {
        const file = input.files[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('اختَر صورة فقط');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('حجم الصورة يجب ألا يتجاوز 5 ميغابايت');
            return;
        }

        const optimizedFile = await prepareImageForUpload(file, 1000, 0.78);
        const upload = getImageUploadDetails(optimizedFile, 'categories/');

        const { error: uploadError } = await sb.storage
            .from('product-images')
            .upload(upload.path, optimizedFile, {
                cacheControl: IMAGE_CACHE_SECONDS,
                upsert: false,
                contentType: upload.contentType
            });

        if (uploadError) {
            alert('تعذر رفع الصورة: ' + uploadError.message);
            return;
        }

        const imageUrl = sb.storage
            .from('product-images')
            .getPublicUrl(upload.path).data.publicUrl;

        const { error } = await sb
            .from('categories')
            .update({ image_url: imageUrl })
            .eq('id', id);

        if (error) {
            alert('تعذر تحديث الصورة: ' + error.message);
            return;
        }

        alert('تم تغيير صورة الصنف بنجاح');
        await loadCategoriesAdmin();
    };

    input.click();
}


// ==============================
// حذف الصنف
// ==============================

async function deleteCategory(id) {
    if (!confirm('هل تريد حذف هذا التصنيف نهائياً؟')) return;

    const { data, error } = await sb
        .from('categories')
        .delete()
        .eq('id', id)
        .select('id');

    if (error) {
        alert('تعذر حذف التصنيف: ' + error.message);
        return;
    }

    if (!data || data.length === 0) {
        alert('لم يتم الحذف. تحقق من صلاحيات Supabase.');
        return;
    }

    alert('تم حذف التصنيف بنجاح');
    await loadCategoriesAdmin();
}


// ==============================
 // إنشاء كتالوج المفرق أو الجملة عبر نافذة الطباعة (حفظ كـ PDF)
 // ==============================
async function generateCatalog(type) {
    const msg = document.getElementById('catalogMsg');
    const buttons = document.querySelectorAll('#catalogPanel button[onclick*="generateCatalog"]');
    if (!msg) return;
    buttons.forEach(b => b.disabled = true);
    msg.textContent = 'جارٍ تجهيز ملف PDF للتحميل...';

    try {
        const { data: products, error } = await sb.from('products')
            .select('id,name,price,image_url,category,discount_percent,is_active')
            .eq('is_active', true)
            .order('category', { ascending: true });
        if (error) throw new Error('تعذر تحميل المنتجات: ' + error.message);

        let wholesaleMap = new Map();
        if (type === 'wholesale') {
            const { data, error: priceError } = await sb.from('product_wholesale_prices')
                .select('product_id,wholesale_price');
            if (priceError) throw new Error('تعذر تحميل أسعار الجملة: ' + priceError.message);
            wholesaleMap = new Map((data || []).map(x => [Number(x.product_id), Number(x.wholesale_price)]));
        }

        const list = (products || [])
            .filter(p => type === 'retail' || wholesaleMap.has(Number(p.id)))
            .sort((a, b) => {
                const categoryCompare = String(a.category || '').localeCompare(String(b.category || ''), 'ar');
                if (categoryCompare !== 0) return categoryCompare;
                return String(a.name || '').localeCompare(String(b.name || ''), 'ar');
            });
        if (!list.length) throw new Error(type === 'retail' ? 'لا توجد منتجات نشطة.' : 'لا توجد منتجات لها سعر جملة محدد.');

        const title = type === 'retail' ? 'كتالوج أسعار المفرق' : 'كتالوج أسعار الجملة';
        const cards = list.map(p => {
            const price = type === 'retail'
                ? Number(p.price || 0) * (1 - Number(p.discount_percent || 0) / 100)
                : wholesaleMap.get(Number(p.id));
            return `<article class="product">
              ${p.image_url ? `<img crossorigin="anonymous" src="${esc(p.image_url)}" alt="">` : '<div class="noimg">💡</div>'}
              <h3>${esc(p.name)}</h3>
              ${p.category ? `<div class="category">${esc(p.category)}</div>` : ''}
              <strong>${money(price)} د.أ</strong>
            </article>`;
        }).join('');

        if (!window.html2pdf) {
            msg.textContent = 'تحميل أداة إنشاء PDF...';
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
                script.onload = resolve;
                script.onerror = () => reject(new Error('تعذر تحميل أداة PDF. تحقق من الإنترنت وحاول مرة أخرى.'));
                document.head.appendChild(script);
            });
        }

        const holder = document.createElement('div');
        holder.style.cssText = 'position:fixed;left:0;top:0;width:700px;min-width:700px;max-width:700px;min-height:100px;background:#fff;z-index:2147483647;pointer-events:none;display:block;visibility:visible;opacity:1;overflow:visible;';
        holder.innerHTML = `<div dir="rtl" style="width:700px;min-width:700px;max-width:700px;box-sizing:border-box;font-family:Tahoma,Arial;color:#082b5c;background:#fff;direction:rtl">
          <header style="display:block;width:700px;box-sizing:border-box;background:#082b5c;color:white;padding:22px;text-align:center;border-bottom:6px solid #ffbf18">
            <h1 style="margin:0 0 8px;font-size:25px">💡 توزيعات عصام البطاينه</h1>
            <p style="margin:0">للأدوات الكهربائية والإنارة — ${title}</p>
          </header>
          <main class="grid" style="display:grid;width:700px;box-sizing:border-box;direction:rtl;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:12px">${cards}</main>
          <footer style="display:block;width:700px;box-sizing:border-box;text-align:center;padding:18px;font-weight:bold">© توزيعات عصام البطاينه للأدوات الكهربائية والإنارة</footer>
        </div>`;
        const style = document.createElement('style');
        style.textContent = '.product{box-sizing:border-box;width:100%;border:1px solid #d7e2ef;border-radius:10px;padding:8px;text-align:center;min-height:170px;page-break-inside:avoid!important;break-inside:avoid!important}.product img{display:block;width:100%;height:90px;object-fit:contain}.noimg{height:90px;font-size:38px;display:grid;place-items:center}h3{font-size:13px;margin:6px 0}.category{color:#687b91;font-size:12px;margin-bottom:6px}strong{display:inline-block;background:#fff3c4;color:#082b5c;padding:7px 12px;border-radius:8px;font-size:14px}';
        holder.appendChild(style);
        document.body.appendChild(holder);

        await Promise.all([...holder.querySelectorAll('img')].map(img => {
            if (img.complete) return Promise.resolve();
            return new Promise(resolve => { img.onload = resolve; img.onerror = resolve; });
        }));

        msg.textContent = 'جارٍ إنشاء ملف PDF...';
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const catalogContent = holder.firstElementChild;
        const blob = await window.html2pdf().set({
            margin: 5,
            filename: type === 'retail' ? 'catalog-retail.pdf' : 'catalog-wholesale.pdf',
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', width: 700, windowWidth: 794, scrollX: 0, scrollY: 0, logging: false },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
            pagebreak: { mode: ['css'], avoid: ['.product'] }
        }).from(catalogContent).outputPdf('blob');

        holder.remove();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = type === 'retail' ? 'catalog-retail.pdf' : 'catalog-wholesale.pdf';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        msg.textContent = 'تم إنشاء ملف PDF وبدء تنزيله. افحص مجلد التنزيلات في هاتفك.';
    } catch (error) {
        msg.textContent = error?.message || 'حدث خطأ أثناء إنشاء الكتالوج.';
    } finally {
        buttons.forEach(b => b.disabled = false);
    }
}

// ==============================
// التنقل بين أقسام لوحة الإدارة
// ==============================

function goToPanel(panelId) {
  



  const ids = [
 'homePanel','ordersPanel','specialOrdersPanel','productPanel','productsPanel',
 'categoriesPanel','catalogPanel','wholesalePanel','loyaltyPanel','discountCodesPanel','createMerchantPanel','pushPanel'
];




    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
    });

    if (panelId === 'productsPanel') {
        const productPanel = document.getElementById('productPanel');
        const productsPanel = document.getElementById('productsPanel');

        if (productPanel) productPanel.hidden = false;
        if (productsPanel) productsPanel.hidden = false;
    } else {
        const el = document.getElementById(panelId);
        if (el) el.hidden = false;
    }

    if (panelId === 'specialOrdersPanel') loadSpecialOrders();
    if (panelId === 'wholesalePanel') {
        loadWholesaleRequests();
    }
    if (panelId === 'loyaltyPanel') {
        loadLoyaltyAdmin();
    }
    if (panelId === 'discountCodesPanel') { loadDiscountCampaigns(); searchDiscountCustomers(); }
}


// ==============================
// إدارة نقاط الولاء
// ==============================
async function loadLoyaltyAdmin() {
    const customerSelect = document.getElementById('loyaltyCustomerSelect');
    const historyHost = document.getElementById('loyaltyAdminHistory');
    if (!customerSelect || !historyHost) return;

    historyHost.textContent = 'جارٍ تحميل الحركات...';

    const [{ data: customers, error: customersError }, { data: entries, error: entriesError }] = await Promise.all([
        sb.from('customer_profiles')
            .select('id,full_name,phone,store_name')
            .order('full_name'),
        sb.from('loyalty_points_ledger')
            .select('id,user_id,points,entry_type,description,created_at')
            .order('created_at', { ascending: false })
            .limit(100)
    ]);

    if (customersError || entriesError) {
        historyHost.textContent = 'تعذر تحميل بيانات النقاط: ' + (customersError || entriesError).message;
        return;
    }

    const customerMap = new Map((customers || []).map(c => [c.id, c]));
    customerSelect.innerHTML = '<option value="">اختر الزبون</option>' +
        (customers || []).map(c => `
            <option value="${c.id}">${esc(c.full_name || 'بدون اسم')} — ${esc(c.phone || '')}${c.store_name ? ' — ' + esc(c.store_name) : ''}</option>
        `).join('');

    const labels = {earn:'مكافأة فاتورة',reversal:'إلغاء نقاط',redeem:'استبدال نقاط',adjustment:'تعديل إداري'};
    historyHost.innerHTML = entries?.length ? entries.map(entry => {
        const customer = customerMap.get(entry.user_id);
        const color = Number(entry.points) > 0 ? '#18a05e' : '#e34b4b';
        const sign = Number(entry.points) > 0 ? '+' : '';
        return `
          <div class="cartline" style="display:flex;gap:10px;flex-wrap:wrap">
            <div style="flex:1;min-width:180px">
              <b>${esc(customer?.full_name || 'حساب غير معروف')}</b>
              <small style="display:block">${esc(labels[entry.entry_type] || entry.entry_type)} — ${esc(entry.description || '')}</small>
              <small>${new Date(entry.created_at).toLocaleString('ar-JO')}</small>
            </div>
            <b style="color:${color}">${sign}${entry.points} نقطة</b>
          </div>
        `;
    }).join('') : '<p>لا توجد حركات نقاط حتى الآن.</p>';
}

document.getElementById('loyaltyAdjustForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const message = document.getElementById('loyaltyAdminMessage');
    const userId = document.getElementById('loyaltyCustomerSelect').value;
    const points = Number(document.getElementById('loyaltyAdjustPoints').value);
    const reason = document.getElementById('loyaltyAdjustReason').value.trim();

    if (!userId || !Number.isInteger(points) || points === 0 || !reason) {
        message.textContent = 'اختر زبوناً وأدخل عدداً صحيحاً غير صفر وسبب التعديل.';
        return;
    }

    message.textContent = 'جارٍ حفظ التعديل...';
    const { error } = await sb.from('loyalty_points_ledger').insert({
        user_id: userId,
        entry_type: 'adjustment',
        points,
        description: reason
    });

    if (error) {
        message.textContent = 'تعذر حفظ التعديل: ' + error.message;
        return;
    }

    message.textContent = 'تم حفظ تعديل النقاط.';
    document.getElementById('loyaltyAdjustPoints').value = '';
    document.getElementById('loyaltyAdjustReason').value = '';
    await loadLoyaltyAdmin();
});

// ==============================
// طلبات تجار الجملة
// ==============================

async function loadWholesaleRequests() {
    const host = document.getElementById('wholesaleRequests');

    if (!host) return;

    host.textContent = 'جارٍ تحميل الطلبات...';

    const { data, error } = await sb
        .from('customer_profiles')
        .select('id, full_name, phone, store_name, city, created_at')
        .eq('merchant_status', 'pending')
        .order('created_at', { ascending: false });

    if (error) {
        host.textContent = 'تعذر تحميل الطلبات: ' + error.message;
        return;
    }

    if (!data || data.length === 0) {
        host.textContent = 'لا توجد طلبات جديدة حالياً.';
        return;
    }

    host.innerHTML = data.map(p => `
        <div class="cartline" style="display:block;margin-bottom:12px;padding:15px">

            <h3>${esc(p.full_name || 'بدون اسم')}</h3>

            <p>📱 الهاتف: ${esc(p.phone || 'غير متوفر')}</p>

            <p>🏪 المحل: ${esc(p.store_name || 'غير متوفر')}</p>

            <p>📍 المدينة: ${esc(p.city || 'غير متوفرة')}</p>

            <p>
                تاريخ الطلب:
                ${p.created_at
                    ? new Date(p.created_at).toLocaleString('ar-JO')
                    : 'غير متوفر'}
            </p>

            <div class="wholesale-actions">
                <button
                    class="approve-btn"
                    onclick="approveWholesale('${p.id}')"
                >
                    ✅ موافقة
                </button>

                <button
                    class="reject-btn"
                    onclick="rejectWholesale('${p.id}')"
                >
                    ❌ رفض
                </button>
            </div>

        </div>
    `).join('');
}


// ==============================
// الموافقة على تاجر الجملة
// ==============================

async function approveWholesale(id) {
    if (!confirm('هل تريد الموافقة على طلب التاجر؟')) return;

    const { data, error } = await sb
        .from('customer_profiles')
        .update({
            account_type: 'wholesale',
            merchant_status: 'approved'
        })
        .eq('id', id)
        .select('id');

    if (error) {
        alert('تعذرت الموافقة: ' + error.message);
        return;
    }

    if (!data || data.length === 0) {
        alert('لم تتم الموافقة. تحقق من صلاحيات الإدارة.');
        return;
    }

    alert('✅ تمت الموافقة على التاجر.');
    await loadWholesaleRequests();
}


// ==============================
// رفض طلب تاجر الجملة
// ==============================

async function rejectWholesale(id) {
    if (!confirm('هل تريد رفض طلب التاجر؟')) return;

    const { data, error } = await sb
        .from('customer_profiles')
        .update({
            account_type: 'retail',
            merchant_status: 'rejected'
        })
        .eq('id', id)
        .select('id');

    if (error) {
        alert('تعذر رفض الطلب: ' + error.message);
        return;
    }

    if (!data || data.length === 0) {
        alert('لم يتم رفض الطلب. تحقق من صلاحيات الإدارة.');
        return;
    }

    alert('تم رفض الطلب.');
    await loadWholesaleRequests();
}



/* إدارة أكواد الخصم للمفرق والجملة */
async function loadDiscountCampaigns() {
    const host = document.getElementById('discountCampaignList');
    if (!host) return;
    host.textContent = 'جارٍ تحميل الأكواد...';
    const { data, error } = await sb.from('discount_campaigns').select('*').order('created_at', { ascending: false });
    if (error) { host.textContent = 'تعذر تحميل الأكواد: ' + error.message; return; }
    if (!data?.length) { host.innerHTML = '<p>لا توجد أكواد خصم حتى الآن.</p>'; return; }
    host.innerHTML = data.map(c => {
        const audience = c.audience_type === 'all' ? 'جميع الزبائن' : c.audience_type === 'wholesale' ? 'تجار الجملة' : 'زبائن المفرق';
        const expired = c.expires_at && new Date(c.expires_at) <= new Date();
        const exhausted = c.max_uses !== null && Number(c.used_count) >= Number(c.max_uses);
        const active = Boolean(c.is_active) && !expired && !exhausted;
        const status = !c.is_active ? 'موقوف' : expired ? 'منتهي' : exhausted ? 'مكتمل الاستخدام' : 'فعال';
        return `
          <article class="cartline" style="display:block;border:1px solid #dce5f0;border-radius:12px;margin:12px 0;padding:14px">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
              <strong style="font-size:19px;letter-spacing:1px;color:#082b5c">${esc(c.code)}</strong>
              <span class="status" style="background:${active?'#dcfce7':'#fee2e2'};color:${active?'#166534':'#991b1b'}">${status}</span>
            </div>
            <p style="margin:8px 0">الفئة: <b>${audience}</b> | الخصم: <b>${money(c.discount_percent)}%</b></p>
            <p style="margin:5px 0">الاستخدامات: <b>${Number(c.used_count)}</b> / <b>${c.max_uses === null ? 'غير محدود' : Number(c.max_uses)}</b> | لكل حساب: <b>${Number(c.per_user_limit)}</b></p>
            <p style="margin:5px 0">الانتهاء: <b>${c.expires_at ? new Date(c.expires_at).toLocaleString('ar-JO') : 'بدون تاريخ انتهاء'}</b></p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
              <button type="button" class="small-btn secondary" onclick="toggleDiscountCampaign(${c.id},${!c.is_active})">${c.is_active?'⏸ إيقاف الكود':'▶ تفعيل الكود'}</button>
              <button type="button" class="small-btn reject-btn" onclick="deleteDiscountCampaign(${c.id})">🗑 حذف</button>
            </div>
          </article>`;
    }).join('');
}
document.getElementById('discountCampaignForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const message = document.getElementById('discountCampaignMessage');
    const code = document.getElementById('campaignCode').value.trim().toUpperCase().replace(/\s+/g,'');
    const audience_type = document.getElementById('campaignAudience').value;
    const discount_percent = Number(document.getElementById('campaignPercent').value);
    const maxRaw = document.getElementById('campaignMaxUses').value;
    const per_user_limit = Number(document.getElementById('campaignPerUserLimit').value || 1);
    const expiryRaw = document.getElementById('campaignExpiry').value;
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) { message.textContent = 'استخدم 3 إلى 32 حرفاً أو رقماً، بدون مسافات.'; return; }
    if (!(discount_percent > 0 && discount_percent <= 100) || !(per_user_limit >= 1)) { message.textContent = 'تحقق من نسبة الخصم وعدد مرات الاستخدام.'; return; }
    const payload = { code, audience_type, discount_percent, max_uses: maxRaw ? Number(maxRaw) : null, per_user_limit, expires_at: expiryRaw ? new Date(expiryRaw).toISOString() : null, is_active: true };
    if (payload.max_uses !== null && (!Number.isInteger(payload.max_uses) || payload.max_uses < 1)) { message.textContent = 'عدد الاستخدامات يجب أن يكون رقماً صحيحاً أكبر من صفر.'; return; }
    message.textContent = 'جارٍ إنشاء الكود...';
    const { error } = await sb.from('discount_campaigns').insert(payload);
    if (error) { message.textContent = error.code === '23505' ? 'هذا الكود موجود مسبقاً، اختر كوداً آخر.' : 'تعذر إنشاء الكود: ' + error.message; return; }
    message.textContent = '✅ تم إنشاء كود الخصم بنجاح.';
    e.target.reset();
    document.getElementById('campaignPerUserLimit').value = '1';
    await loadDiscountCampaigns();
});
async function toggleDiscountCampaign(id, is_active) {
    const { error } = await sb.from('discount_campaigns').update({is_active}).eq('id',id);
    if (error) { alert('تعذر تحديث الكود: ' + error.message); return; }
    await loadDiscountCampaigns();
}
async function deleteDiscountCampaign(id) {
    if (!confirm('هل تريد حذف كود الخصم؟')) return;
    const { error } = await sb.from('discount_campaigns').delete().eq('id',id);
    if (error) { alert('تعذر حذف الكود: ' + error.message); return; }
    await loadDiscountCampaigns();
}



/* إنشاء كود خصم شخصي يظهر داخل حساب الزبون */
let discountCustomerSearchTimer = null;
async function searchDiscountCustomers() {
    clearTimeout(discountCustomerSearchTimer);
    discountCustomerSearchTimer = setTimeout(async () => {
        const search = document.getElementById('personalDiscountCustomerSearch')?.value || '';
        const select = document.getElementById('personalDiscountCustomer');
        if (!select) return;
        select.innerHTML = '<option value="">جارٍ البحث...</option>';
        const { data, error } = await sb.rpc('admin_search_discount_customers', { p_search: search.trim() });
        if (error) {
            select.innerHTML = '<option value="">تعذر تحميل الزبائن</option>';
            console.error(error);
            return;
        }
        select.innerHTML = '<option value="">اختر الزبون</option>' + (data || []).map(c => {
            const name = String(c.full_name || 'بدون اسم').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
            const phone = String(c.phone || '');
            return '<option value="' + c.id + '">' + name + (phone ? ' - ' + phone : '') + '</option>';
        }).join('');
    }, 250);
}
async function createPersonalCustomerDiscountCode(e) {
    e.preventDefault();
    const message = document.getElementById('personalDiscountMessage');
    const userId = document.getElementById('personalDiscountCustomer')?.value;
    const percent = Number(document.getElementById('personalDiscountPercent')?.value);
    const code = document.getElementById('personalDiscountCode')?.value.trim().toUpperCase().replace(/\s+/g,'') || null;
    if (!userId) { message.textContent = 'اختر الزبون أولاً.'; return; }
    if (!(percent > 0 && percent <= 100)) { message.textContent = 'أدخل نسبة خصم بين 0 و100.'; return; }
    message.textContent = 'جارٍ إنشاء الكود...';
    const { data, error } = await sb.rpc('admin_create_customer_discount_code', {
        p_user_id: userId,
        p_discount_percent: percent,
        p_code: code
    });
    if (error) {
        message.textContent = 'تعذر إنشاء الكود: ' + error.message;
        return;
    }
    const result = Array.isArray(data) ? data[0] : data;
    message.textContent = '✅ تم إنشاء الكود ' + result.code + ' للزبون ' + (result.customer_name || '') + ' بنسبة ' + result.discount_percent + '%. سيظهر في حسابه الآن.';
    document.getElementById('personalDiscountCode').value = '';
    await loadDiscountCampaigns();
}
document.getElementById('personalDiscountCodeForm')?.addEventListener('submit', createPersonalCustomerDiscountCode);


// ==============================
// بدء تشغيل لوحة الإدارة
// ==============================

document.getElementById('merchantCreateForm').addEventListener('submit', async e => {
    e.preventDefault();

    const f = new FormData(e.target);
    const msg = document.getElementById('merchantCreateMsg');

    msg.textContent = 'جارٍ إنشاء الحساب...';

    const { data: { session }, error: sessionError } = await sb.auth.getSession();

    if (sessionError || !session) {
        msg.textContent = 'يرجى تسجيل الدخول من جديد';
        return;
    }

    const { data, error } = await sb.functions.invoke('clever-responder', {
    headers: {
        Authorization: `Bearer ${session.access_token}`
    },
    body: {
        full_name: f.get('full_name'),
        email: f.get('email'),
        phone: f.get('phone'),
        store_name: f.get('store_name'),
        city: f.get('city'),
        password: f.get('password')
    }
});


        

    if (error) {
    let details = error.message;

    try {
        const response = await error.context?.json?.();
        details = response?.error || response?.message || details;
    } catch (e) {}

    msg.textContent = 'تعذر إنشاء الحساب: ' + details;
    return;
}




    if (data?.error) {
        msg.textContent = 'تعذر إنشاء الحساب: ' + data.error;
        return;
    }

    msg.textContent = 'تم إنشاء حساب التاجر بنجاح.';
    e.target.reset();
});


checkSession();


async function deleteOrder(orderId) {
    if (!confirm('هل أنت متأكد من حذف الفاتورة والطلب بالكامل؟')) {
        return;
    }

    const { error: itemsError } = await sb
        .from('order_items')
        .delete()
        .eq('order_id', orderId);

    if (itemsError) {
        alert('تعذر حذف تفاصيل الطلب: ' + itemsError.message);
        return;
    }

    const { error } = await sb
        .from('orders')
        .delete()
        .eq('id', orderId);

    if (error) {
        alert('تعذر حذف الطلب: ' + error.message);
        return;
    }

    alert('تم حذف الفاتورة بنجاح');
    loadOrders();
}


async function printInvoice(orderId) {
    const { data: order, error: orderError } = await sb
        .from('orders')
        .select('*,order_items(*,products(image_url,discount_percent,offer_discount_percent,offer_start_at,offer_end_at))')
        .eq('id', orderId)
        .single();
    if (orderError || !order) {
        alert('تعذر تحميل بيانات الفاتورة: ' + (orderError?.message || 'الطلب غير موجود'));
        return;
    }

    const productIds = (order.order_items || []).map(item => item.product_id).filter(Boolean);
    const [{ data: profile }, { data: wholesaleRows }, { data: pointRows }] = await Promise.all([
        order.user_id
            ? sb.from('customer_profiles').select('account_type,merchant_status').eq('id', order.user_id).maybeSingle()
            : Promise.resolve({ data: null }),
        productIds.length
            ? sb.from('product_wholesale_prices').select('product_id,wholesale_price').in('product_id', productIds)
            : Promise.resolve({ data: [] }),
        sb.from('loyalty_points_ledger').select('entry_type,points').eq('order_id', orderId)
    ]);

    const wholesalePrices = new Map((wholesaleRows || []).map(row => [Number(row.product_id), Number(row.wholesale_price)]));
    const isApprovedWholesale = profile?.account_type === 'wholesale' && profile?.merchant_status === 'approved';
    let correctedOldWholesalePrices = false;

    const rows = (order.order_items || []).map((item, index) => {
        const product = item.products || {};
        const storedUnit = Number(item.price || 0);
        const wholesalePrice = wholesalePrices.get(Number(item.product_id));
        const now = Date.now();
        const offerStart = product.offer_start_at ? Date.parse(product.offer_start_at) : NaN;
        const offerEnd = product.offer_end_at ? Date.parse(product.offer_end_at) : NaN;
        const activeOffer = Number(product.offer_discount_percent || 0) > 0 &&
            Number.isFinite(offerStart) && Number.isFinite(offerEnd) && now >= offerStart && now < offerEnd;
        const discountPercent = activeOffer ? Number(product.offer_discount_percent || 0) : Number(product.discount_percent || 0);
        const needsLegacyWholesaleDiscount = isApprovedWholesale &&
            Number.isFinite(wholesalePrice) && discountPercent > 0 &&
            Math.abs(storedUnit - wholesalePrice) < 0.011;
        const unitPrice = needsLegacyWholesaleDiscount
            ? Math.round(wholesalePrice * (1 - discountPercent / 100) * 100) / 100
            : storedUnit;
        if (needsLegacyWholesaleDiscount) correctedOldWholesalePrices = true;
        const quantity = Number(item.quantity || 0);
        return {
            number: index + 1,
            image: product.image_url || '',
            name: item.product_name || '',
            quantity,
            unitPrice,
            subtotal: Math.round(unitPrice * quantity * 100) / 100,
            discountPercent: needsLegacyWholesaleDiscount ? discountPercent : 0
        };
    });

    const redeemedPoints = (pointRows || [])
        .filter(row => row.entry_type === 'redeem' && Number(row.points) < 0)
        .reduce((sum, row) => sum + Math.abs(Number(row.points)), 0);
    const pointsValue = redeemedPoints / 100;
    const lineTotal = rows.reduce((sum, row) => sum + row.subtotal, 0);
    const finalTotal = correctedOldWholesalePrices
        ? Math.max(0, Math.round((lineTotal - pointsValue) * 100) / 100)
        : Number(order.total || 0);

    const customer = 'الاسم: ' + esc(order.customer_name || '') +
        ' | الهاتف: ' + esc(order.phone || '') +
        ' | العنوان: ' + esc(order.address || '—');
    const date = new Date(order.created_at).toLocaleString('ar-JO');
    const statusLabels = { new: 'جديد', processing: 'قيد التجهيز', completed: 'مكتمل', cancelled: 'ملغي' };
    const status = statusLabels[order.status] || order.status || '—';
    const rowsHtml = rows.map(row =>
        '<tr><td>' + row.number + '</td><td><div class="prod">' +
        (row.image ? '<img src="' + esc(row.image) + '">' : '') +
        '<span>' + esc(row.name) + (row.discountPercent ? '<small class="discount">خصم ' + row.discountPercent + '%</small>' : '') +
        '</span></div></td><td>' + row.quantity + '</td><td>' + row.unitPrice.toFixed(2) +
        ' د.أ</td><td>' + row.subtotal.toFixed(2) + ' د.أ</td></tr>'
    ).join('');

    const w = window.open('', '_blank');
    if (!w) {
        alert('اسمح بفتح النوافذ المنبثقة للطباعة');
        return;
    }
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>فاتورة ' + esc(orderId) + '</title><style>' +
        '*{box-sizing:border-box}@page{size:A4;margin:4mm}body{margin:0;font-family:Tahoma,Arial;color:#061b35;background:#f4f8ff;font-size:16px}.sheet{min-height:289mm;height:auto;display:flex;flex-direction:column;page-break-inside:auto;break-inside:auto;border:1px solid #8fa9c8;border-radius:18px;padding:0 14px 14px;overflow:visible;background:#f6faff}' +
        '.head{margin:0 -14px 14px;padding:16px 18px;background:#05294f;color:#fff;border-bottom:6px solid #ffc400;display:flex;direction:ltr;justify-content:space-between;align-items:center;border-radius:0 0 22px 22px}.brand{direction:rtl;font-weight:bold;font-size:20px;line-height:1.4}.brand small{display:block;font-size:14px}.badge{background:linear-gradient(135deg,#ffe16a,#ffc000);color:#05294f;border-radius:32px;padding:8px 20px;font-size:23px;font-weight:bold}' +
        '.meta{display:flex;direction:ltr;justify-content:space-between;gap:8px;margin-bottom:8px}.date{direction:rtl;background:#eaf3ff;border:1px solid #91a9c6;border-radius:25px;padding:9px;font-size:15px}.num{direction:rtl;background:#05294f;color:white;border-radius:25px;padding:9px 14px;font-weight:bold;font-size:16px}' +
        '.boxes{display:grid;grid-template-columns:1fr 1fr;gap:8px}.box{border:1px solid #bdcbdc;border-radius:12px;overflow:hidden;min-height:105px}.box h3{margin:0;background:linear-gradient(90deg,#e5effb,#d9e7f6);padding:9px;font-size:16px}.box p{padding:10px;line-height:1.6;margin:0;font-weight:bold;font-size:16px}.state{text-align:center;margin:10px;font-weight:bold;font-size:17px}.state span{background:#08752b;color:white;border-radius:25px;padding:6px 14px}' +
        'table{width:100%;border-collapse:collapse;margin:10px 0;border:1px solid #bdcbdc;font-size:14px}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th{background:#06264a;color:white;padding:9px;font-size:15px}td{border:1px solid #bdcbdc;padding:8px;text-align:center;font-weight:bold;font-size:14px}tr:nth-child(even){background:#e7f1fc}.prod{display:flex;align-items:center;text-align:right;gap:8px}.prod img{width:48px;height:48px;object-fit:contain}.discount{display:block;color:#08752b;font-size:12px;margin-top:3px}' +
        '.summary{width:84%;margin-right:auto;background:#05294f;color:white;border-radius:18px;padding:10px;margin-top:12px}.line{display:flex;justify-content:space-between;padding:9px;font-size:17px;font-weight:bold}.final{background:linear-gradient(90deg,#ffe16a,#ffc000);color:#071d3b;border-radius:12px;font-size:19px}.foot{margin:auto -14px -14px;padding:24px 18px;background:#05294f;border-top:6px solid #ffc000;border-radius:45% 45% 0 0 / 18% 18% 0 0;text-align:center;color:white;font-size:20px;font-weight:bold}@media print{body{margin:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.sheet{min-height:0;height:auto;overflow:visible;border:0;border-radius:0;page-break-inside:auto;break-inside:auto}.foot{break-inside:avoid;page-break-inside:avoid}}' +
        '</style></head><body><main class="sheet">' +
        '<header class="head"><div class="brand">🛒 توزيعات عصام البطاينه<small>للأدوات الكهربائية والإنارة</small></div><div class="badge">فاتورة ▤</div></header>' +
        '<div class="meta"><div class="date">' + date + '</div><div class="num">رقم الطلب: ' + esc(orderId) + ' ▤</div></div>' +
        '<div class="boxes"><section class="box"><h3>🏬 بيانات المحل</h3><p style="text-align:center;font-size:18px">توزيعات عصام البطاينه<br><span style="color:#ffc000">━━━━━━</span></p></section><section class="box"><h3>👤 بيانات الزبون</h3><p>' + customer + '</p></section></div>' +
        '<div class="state">حالة الطلب: <span>' + status + '</span></div>' +
        '<table><thead><tr><th>#</th><th>المنتج</th><th>الكمية</th><th>سعر الوحدة بعد الخصم</th><th>الإجمالي بعد الخصم</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
        '<div class="summary"><div class="line"><span>إجمالي الأصناف:</span><span>' + lineTotal.toFixed(2) + ' د.أ</span></div>' +
        (pointsValue ? '<div class="line"><span>خصم النقاط:</span><span>-' + pointsValue.toFixed(2) + ' د.أ</span></div>' : '') +
        '<div class="line final"><span>المجموع النهائي:</span><span>' + finalTotal.toFixed(2) + ' د.أ</span></div></div>' +
        '<footer class="foot">✦ شكراً لثقتكم بنا ✦</footer></main><script>window.onload=()=>window.print();<\/script></body></html>');
    w.document.close();
}
// الطلبيات الخاصة

async function loadSpecialOrders(){
 const host=document.getElementById('specialOrders');if(!host)return;host.textContent='جارٍ تحميل الطلبيات...';
 const {data,error}=await sb.from('special_orders').select('*').order('created_at',{ascending:false}).limit(100);
 if(error){host.textContent='تعذر تحميل الطلبيات: '+error.message;return;}
 if(!data?.length){host.textContent='ما في طلبيات خاصة حالياً.';return;}
 const labels={new:'جديد',contacted:'تم التواصل',completed:'مكتمل',cancelled:'ملغي'};
 host.innerHTML=data.map(o=>'<article class="order"><div class="admin-head"><h3>طلبية خاصة #'+o.id+' — '+esc(o.customer_name)+'</h3><span class="status">'+(labels[o.status]||esc(o.status))+'</span></div><p>📞 الهاتف: '+esc(o.phone)+' | <a href="tel:'+esc(o.phone)+'">اتصال</a> | <a target="_blank" rel="noopener" href="https://wa.me/'+String(o.phone||'').replace(/\\D/g,'').replace(/^0/,'962')+'">واتساب</a></p><p><b>تفاصيل الطلب:</b><br>'+esc(o.description).replace(/\\n/g,'<br>')+'</p><p><b>الكمية:</b> '+esc(o.quantity||'غير محددة')+'</p><p><b>ملاحظات:</b> '+esc(o.notes||'—')+'</p><div style="display:flex;gap:10px;flex-wrap:wrap">'+(o.image_urls||[]).map(url=>'<a href="'+esc(url)+'" target="_blank"><img src="'+esc(url)+'" loading="lazy" style="width:125px;height:125px;object-fit:cover;border-radius:10px"></a>').join('')+'</div><p>'+new Date(o.created_at).toLocaleString('ar-JO')+'</p><label>حالة الطلبية</label><select onchange="updateSpecialOrderStatus('+o.id+',this.value)"><option value="new" '+(o.status==='new'?'selected':'')+'>جديد</option><option value="contacted" '+(o.status==='contacted'?'selected':'')+'>تم التواصل</option><option value="completed" '+(o.status==='completed'?'selected':'')+'>مكتمل</option><option value="cancelled" '+(o.status==='cancelled'?'selected':'')+'>ملغي</option></select></article>').join('');
}
async function updateSpecialOrderStatus(id,status){const {error}=await sb.from('special_orders').update({status}).eq('id',id);if(error)alert('تعذر تحديث الحالة: '+error.message);else await loadSpecialOrders();}


/* Admin broadcast push notifications */
const pushSendForm = document.getElementById('pushSendForm');
if (pushSendForm) {
  pushSendForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = document.getElementById('pushSendButton');
    const message = document.getElementById('pushSendMessage');
    const title = document.getElementById('pushTitle').value.trim();
    const body = document.getElementById('pushBody').value.trim();
    const url = document.getElementById('pushUrl').value.trim() || '/';
    if (!url.startsWith('/')) {
      message.textContent = 'اكتب رابطاً داخلياً يبدأ بعلامة /';
      return;
    }
    button.disabled = true;
    message.textContent = 'جارٍ إرسال الإشعار...';
    try {
      const { data: { session }, error: sessionError } = await sb.auth.getSession();
      if (sessionError || !session?.access_token) throw new Error('انتهت جلسة المدير. سجّل الدخول من جديد.');
      const { data, error } = await sb.functions.invoke('push-notifications', {
        body: { action: 'send', title, body, url },
        headers: { Authorization: 'Bearer ' + session.access_token }
      });
      if (error) {
        let detail = error.message || 'تعذر إرسال الإشعار';
        try {
          if (error.context && typeof error.context.text === 'function') {
            const responseText = await error.context.text();
            if (responseText) {
              const payload = JSON.parse(responseText);
              detail = payload.error || payload.message || responseText;
            }
          }
        } catch (_) {}
        throw new Error(detail);
      }
      if (data?.error) throw new Error(data.error);
      const sentCount = Number(data?.sent || 0);
      const failedCount = Number(data?.failed || 0);
      const inAppSaved = data?.savedInApp === true;
      const reasons = Array.isArray(data?.failureDetails)
        ? data.failureDetails.map(item => item.statusCode ? (item.statusCode + ': ' + item.message) : item.message).join(' | ')
        : '';
      message.textContent = (inAppSaved
        ? 'تم حفظ الإشعار داخل المتجر لجميع حسابات الزبائن ✅ '
        : 'تم تنفيذ طلب الإرسال. ') +
        'إشعارات الهاتف: وصل إلى ' + sentCount + ' جهاز، وفشل إلى ' + failedCount + ' جهاز.' +
        (reasons ? ' سبب فشل Push: ' + reasons : '');
      pushSendForm.reset();
      document.getElementById('pushUrl').value = '/';
    } catch (error) {
      console.error('Push send failed:', error);
      message.textContent = 'تعذر إرسال الإشعار: ' + (error.message || 'حاول مرة أخرى.');
    } finally {
      button.disabled = false;
    }
  });
}
