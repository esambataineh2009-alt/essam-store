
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

async function checkSession() {
    const { data: { session }, error } = await sb.auth.getSession();

    if (error) {
        alert('تعذر التحقق من الجلسة: ' + error.message);
        return;
    }

    // تم إلغاء نافذة عرض البريد عند فتح/تحديث لوحة الإدارة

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

    const { error } = await sb.auth.signInWithPassword({
        email: f.get('email'),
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
        loadProducts(),
        loadCategoriesAdmin(),
        loadWholesaleRequests()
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

    host.innerHTML = (data || []).length
        ? data.map(o => {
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
                style="width:65px;height:65px;object-fit:contain;border-radius:8px;background:#fff;"
            >
            <div>
                <b>${esc(i.product_name)}</b>
                <div>الكمية: ${i.quantity}</div>
                <div>السعر: ${money(i.price)} د.أ</div>
                <div>المجموع: ${money(i.subtotal)} د.أ</div>
            </div>
        </div>
    `).join('')}
</div>





                    <p><b>المجموع: ${money(o.total)} د.أ</b></p>



<div style="display:flex;gap:10px;margin:15px 0;">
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
        : 'لا توجد طلبات حتى الآن.';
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
        const ext = (file.name.split('.').pop() || 'jpg')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '') || 'jpg';

        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error: uploadError } = await sb.storage
            .from('product-images')
            .upload(path, file, {
                cacheControl: '3600',
                upsert: false,
                contentType: file.type
            });

        if (uploadError) {
            msg.textContent = 'تعذر رفع الصورة: ' + uploadError.message +
                ' (تأكد من إعداد Storage)';
            return;
        }

        imageUrl = sb.storage
            .from('product-images')
            .getPublicUrl(path).data.publicUrl;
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

    const wholesaleMap = new Map(
        (wholesalePrices || []).map(item => [
            Number(item.product_id),
            item.wholesale_price
        ])
    );

    host.innerHTML = (data || []).map(p => `
        <div class="cartline" style="display:block;margin-bottom:15px;padding:12px">

            <h3>${esc(p.name)}</h3>

            <label>السعر الأصلي (د.أ)</label>
            <input
                type="number"
                id="price-${p.id}"
                value="${p.price}"
                min="0"
                step="0.01"
            >

            <label>سعر الجملة (د.أ)</label>
            <input
                type="number"
                id="wholesale-${p.id}"
                value="${wholesaleMap.get(Number(p.id)) ?? ''}"
                min="0"
                step="0.01"
                placeholder="أدخل سعر الجملة"
            >

            <label>نسبة الخصم (%)</label>
            <input
                type="number"
                id="discount-${p.id}"
                value="${p.discount_percent || 0}"
                min="0"
                max="100"
                step="1"
            >

            <p id="final-${p.id}">
                السعر بعد الخصم:
                ${money(p.price * (1 - (p.discount_percent || 0) / 100))}
                د.أ
            </p>

            <button
                class="small-btn"
                onclick="saveProductPrice(${p.id})"
            >
                حفظ السعر والخصم
            </button>

            <button
                class="small-btn"
                onclick="toggleProduct(${p.id},${!p.is_active})"
            >
                ${p.is_active ? 'إخفاء' : 'إظهار'}
            </button>

            <button
                class="small-btn"
                onclick="deleteProduct(${p.id})"
            >
                حذف
            </button>

        </div>
    `).join('') || 'لا توجد منتجات.';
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
        const ext = (file.name.split('.').pop() || 'jpg')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '') || 'jpg';

        const path = `categories/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error: uploadError } = await sb.storage
            .from('product-images')
            .upload(path, file, {
                cacheControl: '3600',
                upsert: false,
                contentType: file.type
            });

        if (uploadError) {
            msg.textContent = 'تعذر رفع الصورة: ' + uploadError.message;
            return;
        }

        imageUrl = sb.storage
            .from('product-images')
            .getPublicUrl(path).data.publicUrl;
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

        const ext = (file.name.split('.').pop() || 'jpg')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '') || 'jpg';

        const path = `categories/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error: uploadError } = await sb.storage
            .from('product-images')
            .upload(path, file, {
                cacheControl: '3600',
                upsert: false,
                contentType: file.type
            });

        if (uploadError) {
            alert('تعذر رفع الصورة: ' + uploadError.message);
            return;
        }

        const imageUrl = sb.storage
            .from('product-images')
            .getPublicUrl(path).data.publicUrl;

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
// التنقل بين أقسام لوحة الإدارة
// ==============================

function goToPanel(panelId) {
  



  const ids = [
 'homePanel','ordersPanel','productPanel','productsPanel',
 'categoriesPanel','wholesalePanel','createMerchantPanel'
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

    if (panelId === 'wholesalePanel') {
        loadWholesaleRequests();
    }
}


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


function printInvoice(orderId) {
    const order = document.querySelector(
        `.order h3`
    );

    const orders = document.querySelectorAll('.order');

    let selectedOrder = null;

    orders.forEach(el => {
        if (el.querySelector('h3').textContent.includes(`طلب #${orderId}`)) {
            selectedOrder = el;
        }
    });

    if (!selectedOrder) {
        alert('لم يتم العثور على الفاتورة');
        return;
    }

    const printWindow = window.open('', '_blank');

    if (!printWindow) {
        alert('اسمح بفتح النوافذ المنبثقة للطباعة');
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>فاتورة طلب ${orderId}</title>
            <style>
                *{box-sizing:border-box}
                body{font-family:Arial,Tahoma,sans-serif;padding:18px;color:#061d3b;background:#fff;direction:rtl}
                h1,h2{text-align:center;margin:0}
                .invoice{border:2px solid #082b5c;border-radius:16px;padding:22px;background:#fff;overflow:hidden}
                .invoice:before{content:"محلات أبو معين | للأدوات الكهربائية والإنارة";display:block;text-align:center;background:linear-gradient(110deg,#031a35,#0a3970);color:#fff;padding:18px 12px;border-radius:12px;border-bottom:5px solid #ffc400;font-size:23px;font-weight:900;margin-bottom:18px}
                .invoice h1{display:inline-block;width:100%;background:#f0f5fb;color:#082b5c;border:1px solid #c7d6e8;border-radius:12px;padding:12px;margin:0 0 12px;font-size:25px}
                .invoice h2{background:#082b5c;color:#fff;border-radius:10px;padding:10px;margin-bottom:16px;font-size:18px}
                .order{border:1px solid #c8d5e5!important;border-right:5px solid #ffc400!important;border-radius:13px!important;padding:16px!important;margin:0!important;background:#fff!important;color:#061d3b!important}
                .admin-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid #dce5ef;padding-bottom:12px;margin-bottom:12px}
                .admin-head h3{font-size:18px;color:#082b5c!important}
                .status{display:inline-block;background:#e5f6e9!important;color:#08752b!important;border:1px solid #b8e4c4;border-radius:22px;padding:6px 12px;font-weight:800}
                .order p{font-size:13px;line-height:1.8;color:#17395e!important;margin:8px 0}
                .order-items{margin-top:14px}
                .order-items>div{display:flex!important;align-items:center;gap:12px;margin:9px 0!important;padding:10px!important;border:1px solid #d6e0eb!important;border-radius:10px!important;background:#f7faff!important;color:#061d3b!important;break-inside:avoid}
                .order-items img{width:68px!important;height:68px!important;object-fit:contain;background:#fff;border-radius:8px;padding:4px}
                .order-items b{font-size:15px;color:#082b5c}
                .order-items div div{font-size:13px;line-height:1.8;color:#243f60}
                .order>p:last-of-type{background:#082b5c!important;color:#fff!important;border-radius:10px;padding:12px;font-size:19px;font-weight:900;text-align:left}
                button,select,label{display:none!important}
                @page{size:A4;margin:12mm}
                @media print{body{padding:0;background:#fff}.invoice{border-radius:12px}}
            </style>
        </head>
        <body>
            <div class="invoice">
                <h1>فاتورة متجر</h1>
                <h2>طلب رقم ${orderId}</h2>
                ${selectedOrder.innerHTML}
            </div>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}
