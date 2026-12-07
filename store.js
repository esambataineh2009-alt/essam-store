const sb = window.supabase.createClient(STORE_CONFIG.SUPABASE_URL, STORE_CONFIG.SUPABASE_PUBLISHABLE_KEY);
let allProducts=[], cart={};
const money=n=>Number(n||0).toFixed(2);
async function loadProducts(){
 const {data,error}=await sb.from('products').select('*').eq('is_active',true).order('name');
 const host=document.getElementById('products');
 if(error){host.innerHTML='<p>تعذر تحميل المنتجات. تأكد من إعداد صلاحيات المنتجات (RLS) ثم حدّث الصفحة.</p>';return}
 allProducts=data||[]; fillCategories(); renderProducts();
}

function fillCategories(){const sel=document.getElementById('category');const values=[...new Set(allProducts.map(p=>p.category).filter(Boolean))];sel.innerHTML='<option value="">كل الأصناف</option>'+values.map(v=>`<option>${esc(v)}</option>`).join('')}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

function renderProducts(){
const q=document.getElementById('search').value.toLowerCase(),cat=document.getElementById('category').value;
const list=allProducts.filter(p=>(p.name+' '+(p.description||'')).toLowerCase().includes(q)&&(!cat||p.category===cat));
document.getElementById('products').innerHTML=list.length?list.map(p=>{
const stock=Math.max(0,Number(p.stock||0));
return `<article class="product">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`:''}<h3>${esc(p.name)}</h3><p class="muted">${esc(p.description||p.category||'')}</p><div class="price">${money(p.price)} د.أ</div><label class="quantity-label" for="qty-${p.id}">الكمية المطلوبة</label><input class="quantity-input" id="qty-${p.id}" type="number" min="1" max="${stock}" step="1" value="1" ${stock<1?'disabled':''}><button onclick="addToCart(${p.id})" ${stock<1?'disabled':''}>${stock<1?'غير متوفر':'أضف للسلة'}</button></article>`
}).join(''):'<p>لا توجد منتجات مطابقة. المدير يستطيع إضافة المنتجات من لوحة الإدارة.</p>'
}



function addToCart(id){const p=allProducts.find(x=>x.id===id);if(!p)return;const input=document.getElementById('qty-'+id);const qty=Number(input?.value);const stock=Math.max(0,Number(p.stock||0));if(!Number.isInteger(qty)||qty<1){alert('أدخل كمية صحيحة لا تقل عن 1.');return}if(stock<1){alert('هذا المنتج غير متوفر حاليًا.');return}if((cart[id]||0)+qty>stock){alert('الكمية المطلوبة أكبر من المتوفر. المتوفر المتبقي: '+Math.max(0,stock-(cart[id]||0)));return}cart[id]=(cart[id]||0)+qty;renderCart();input.value='1'}
function renderCart(){const rows=Object.entries(cart).filter(([id,n])=>n>0).map(([id,n])=>{const p=allProducts.find(x=>x.id===Number(id));return p?`<div class="cartline"><span>${esc(p.name)} × ${n}</span><span>${money(p.price*n)} د.أ <button type="button" onclick="changeQty(${id},-1)">−</button><button type="button" onclick="changeQty(${id},1)">+</button></span></div>`:''}).join('');document.getElementById('cart').innerHTML=rows||'<p class="muted">السلة فارغة.</p>';const total=Object.entries(cart).reduce((s,[id,n])=>{const p=allProducts.find(x=>x.id===Number(id));return s+(p?Number(p.price)*n:0)},0);document.getElementById('total').textContent=money(total)}
function changeQty(id,d){const p=allProducts.find(x=>x.id===Number(id));if(!p)return;const next=Math.max(0,(cart[id]||0)+d);const stock=Math.max(0,Number(p.stock||0));if(next>stock){alert('لا يمكن تجاوز الكمية المتوفرة ('+stock+').');return}cart[id]=next;renderCart()}
document.getElementById('search').addEventListener('input',renderProducts);document.getElementById('category').addEventListener('change',renderProducts);
document.getElementById('orderForm').addEventListener('submit',async e=>{e.preventDefault();const msg=document.getElementById('message');const items=Object.entries(cart).filter(([id,n])=>n>0).map(([id,n])=>({p:allProducts.find(x=>x.id===Number(id)),qty:n})).filter(x=>x.p);if(!items.length){msg.textContent='أضف منتجات إلى السلة أولًا.';return}const f=new FormData(e.target);msg.textContent='جارٍ إرسال الطلب…';const rpcItems=items.map(x=>({product_id:x.p.id,quantity:x.qty}));const {data:orderId,error}=await sb.rpc('submit_store_order',{p_shop_name:f.get('shop_name'),p_customer_name:f.get('customer_name'),p_phone:f.get('phone'),p_address:f.get('address')||'',p_notes:f.get('notes')||'',p_items:rpcItems});if(error){msg.textContent='لم ينجح إرسال الطلب: '+error.message;return}cart={};renderCart();e.target.reset();msg.textContent='تم إرسال طلبك بنجاح! رقم الطلب: '+orderId});
loadProducts();renderCart();