/* Arabic / English storefront language switcher.
   Product and category names are intentionally left unchanged. */
(() => {
  const KEY = 'essam_store_language';
  const dict = {
    'الرئيسية':'Home','المنتجات':'Products','مميزاتنا':'Our Features','اطلب الآن':'Order Now','دخول الإدارة':'Admin Login',
    '🔥 عروض مؤقتة لفترة محدودة':'🔥 Limited-Time Offers','تسوق العروض الآن ←':'Shop Offers Now ←',
    'جودة مضمونة':'Guaranteed Quality','منتجات مختارة بعناية':'Carefully Selected Products','أسعار منافسة':'Competitive Prices',
    'قيمة أفضل لمشترياتك':'Better Value for Your Purchases','طلب سهل وسريع':'Easy & Fast Ordering','اطلب من مكانك':'Order From Anywhere',
    'خدمة ومتابعة':'Service & Support','نهتم بطلبك':'We Care About Your Order','تصفح حسب الصنف':'Browse by Category',
    'جارٍ تحميل الأصناف...':'Loading categories...','← رجوع للتصنيفات':'← Back to Categories','اختر تصنيفاً لعرض المنتجات.':'Choose a category to view products.',
    'الصنف':'Category','كل الأصناف':'All Categories','📦 متابعة مشترياتك':'📦 Track Your Purchases','طلباتي':'My Orders',
    'تابع حالة طلباتك السابقة أو عدّل الطلب المتاح للتعديل':'Track previous orders or edit an order that is still editable',
    '📦 طلباتي السابقة':'📦 Previous Orders','سجّل الدخول لعرض طلباتك.':'Log in to view your orders.',
    '📝 طلب خاص':'📝 Special Request','ابعث طلبية خاصة':'Send a Special Request',
    'اكتب شو محتاج وارفق صور الأصناف، حتى لو مش موجودة بالمتجر.':'Tell us what you need and attach item photos, even if they are not listed in the store.',
    'اسمك':'Your Name','رقم الهاتف':'Phone Number','تفاصيل الطلبية':'Order Details','الكمية المطلوبة (اختياري)':'Requested Quantity (Optional)',
    'صور الطلبية (حتى 5 صور)':'Order Photos (up to 5)','حجم الصورة الواحدة حتى 5 ميغابايت.':'Each image can be up to 5 MB.',
    'ملاحظات إضافية':'Additional Notes','📨 إرسال الطلبية':'📨 Submit Request','🛒 مشترياتك':'🛒 Your Shopping',
    'سلة مشترياتك':'Your Cart','راجع المنتجات والكميات قبل إرسال الطلب':'Review products and quantities before submitting your order',
    'راجع طلبك قبل الإرسال':'Review your order before submitting','المجموع بعد خصم النقاط':'Total After Points Discount','د.أ':'JOD',
    '🎁 كود خصمك الخاص (20%)':'🎁 Your Discount Code (20%)',
    'يُطبق على المنتجات التي لا يوجد عليها خصم مسبق، ويُستخدم مرة واحدة.':'Applies to products that are not already discounted and can be used once.',
    '⭐ استخدام نقاط الولاء':'⭐ Redeem Loyalty Points',
    'كل 100 نقطة تخصم ديناراً واحداً من الطلب. يمكنك استخدام مضاعفات 100 نقطة فقط.':'Every 100 points deduct 1 JOD from your order. Only multiples of 100 points can be used.',
    'بيانات الطلب':'Order Details','إرسال الطلب':'Submit Order','🔒 بياناتك تستخدم لمتابعة طلبك فقط':'🔒 Your information is only used to follow up on your order',
    'حسابي':'My Account','مرحباً بك':'Welcome','أهلاً بك في حسابك':'Welcome to Your Account','🟢 عميل مسجل':'🟢 Registered Customer',
    'حساب تاجر الجملة':'Wholesale Account','إدارة طلب وأسعار الجملة':'Manage wholesale requests and prices',
    'يمكنك التقديم للحصول على أسعار الجملة.':'You can apply for wholesale pricing.','اسم المحل':'Store Name','المدينة':'City',
    'التقديم كتاجر جملة':'Apply for a Wholesale Account','بياناتي الشخصية':'My Personal Details','تعديل الاسم ورقم الهاتف':'Edit your name and phone number',
    'الاسم الكامل':'Full Name','💾 حفظ التعديلات':'💾 Save Changes','نقاط الولاء':'Loyalty Points','رصيد نقاطك وآخر الحركات':'Your points balance and recent activity',
    'نقطة':'Points','تعادل':'Equals','كل 1 دينار مشتريات = نقطة، وكل 100 نقطة = دينار رصيد. تُضاف النقاط بعد اكتمال الفاتورة.':'Earn 1 point for every 1 JOD spent. Every 100 points equal 1 JOD credit. Points are added after the invoice is completed.',
    'آخر حركات النقاط':'Recent Points Activity','جارٍ تحميل الحركات...':'Loading activity...','كود الخصم الخاص بك':'Your Discount Code',
    'اعرض كودك وانسخه لاستخدامه عند الطلب':'View and copy your code to use when ordering','🎁 كود الخصم الخاص بك':'🎁 Your Discount Code',
    '📋 نسخ الكود':'📋 Copy Code','الإشعارات':'Notifications','تنبيهات الطلبات والعروض':'Order and offer notifications',
    'تابع صفحة طلباتي لمعرفة آخر تحديثات طلباتك والعروض.':'Visit My Orders to see the latest order and offer updates.',
    'اللغة':'Language','اختر لغة المتجر':'Choose store language','العربية':'Arabic','مركز المساعدة':'Help Center','الأسئلة الشائعة والدعم':'Frequently asked questions and support',
    '🚪 تسجيل الخروج':'🚪 Log Out','أنت تتصفح كضيف':'You are browsing as a guest',
    'سجّل الدخول لحفظ عناوينك ومتابعة طلباتك.':'Log in to save your addresses and track your orders.',
    'تسجيل الدخول':'Log In','إنشاء حساب':'Create Account','✉️ البريد الإلكتروني':'✉️ Email Address','🔒 كلمة المرور':'🔒 Password',
    'تسجيل الدخول ←':'Log In ←','📝 إنشاء حساب جديد':'📝 Create a New Account','إنشاء الحساب ✚':'Create Account ✚',
    'عندك حساب؟ تسجيل الدخول':'Already have an account? Log In','التقديم للحصول على أسعار الجملة.':'Apply for wholesale pricing.',
    'الكمية':'Quantity','الكمية المطلوبة':'Requested Quantity','تقليل الكمية':'Decrease quantity','زيادة الكمية':'Increase quantity',
    'أضف للسلة':'Add to Cart','أدخل كمية صحيحة لا تقل عن 1.':'Enter a valid quantity of at least 1.',
    'الصورة غير متاحة':'Image unavailable','لا توجد أصناف حالياً':'No categories available right now.',
    'لا توجد منتجات ضمن التصنيفات حالياً.':'No products in these categories right now.','🔥 العروض والخصومات':'🔥 Offers & Discounts',
    'لا توجد عروض حالياً.':'There are no offers right now.','لا توجد منتجات مطابقة.':'No matching products found.',
    '🔥 تمت إضافة العرض إلى السلة':'🔥 Offer added to cart','✅ تم إضافة السلعة إلى السلة بنجاح 🛒':'✅ Item added to cart successfully 🛒',
    'السلة فارغة.':'Your cart is empty.','النقاط غير صالحة أو رصيدك غير كافٍ أو قيمة الخصم أكبر من الطلب.':'Invalid points, insufficient balance, or discount exceeds the order total.',
    'لا يوجد في السلة منتجات مؤهلة لهذا الخصم.':'There are no eligible products in the cart for this discount.',
    '🧾 فاتورتك':'🧾 Your Invoice','فاتورة الطلب':'Order Invoice','📥 حفظ صورة الفاتورة':'📥 Save Invoice Image',
    '📄 حفظ الفاتورة PDF':'📄 Save Invoice PDF','ميزة PDF غير متاحة حالياً. احفظ صورة الفاتورة بدلاً منها.':'PDF is not available right now. Save the invoice image instead.',
    'تعذر إنشاء صورة الفاتورة. حاول تحديث الصفحة.':'Could not create the invoice image. Please refresh the page.',
    'انتهى العرض':'Offer ended','العروض':'Offers','أضف منتجات إلى السلة أولًا.':'Add products to your cart first.',
    'جارٍ إرسال الطلب…':'Submitting order…','راجع عدد نقاط الولاء قبل إرسال الطلب.':'Please check your loyalty points before submitting the order.',
    'لم ينجح إرسال الطلب: ':'Order submission failed: ','تم إرسال الطلب، لكن تعذر إنشاء الفاتورة. يرجى المحاولة مرة أخرى.':'Your order was submitted, but the invoice could not be created. Please try again.',
    'جارٍ إنشاء الحساب...':'Creating account...','تعذر إنشاء الحساب: ':'Could not create account: ',
    'تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب إذا طُلب منك ذلك.':'Account created! Check your email to confirm your account if required.',
    'جارٍ تسجيل الدخول...':'Logging in...','جارٍ التحقق...':'Verifying...','تعذر تسجيل الدخول: ':'Could not log in: ',
    'تم تسجيل الدخول، لكن تعذر تحميل بيانات الحساب. حاول تحديث الصفحة أو تواصل معنا.':'Logged in, but account details could not be loaded. Refresh the page or contact us.',
    'خطأ غير معروف':'Unknown error','تسجيل الدخول ←':'Log In ←','تعذر تحميل نقاط الولاء حالياً.':'Could not load loyalty points right now.',
    'إضافة نقاط من فاتورة مكتملة':'Points added from completed invoice','إلغاء نقاط فاتورة':'Invoice points reversed',
    'استخدام نقاط':'Points redeemed','تعديل إداري':'Admin adjustment','حركة نقاط':'Points activity',
    'لا توجد حركات نقاط حتى الآن.':'No points activity yet.','تم استخدام الكود مسبقاً.':'This code has already been used.',
    'متاح للاستخدام مرة واحدة عند إتمام الطلب.':'Available for one-time use when completing an order.',
    'تم نسخ الكود':'Code copied','يرجى تسجيل الدخول.':'Please log in.','البريد الإلكتروني: ':'Email: ',
    '✅ تمت الموافقة على حسابك كتاجر جملة.':'✅ Your wholesale account has been approved.',
    '⏳ طلبك قيد المراجعة، بانتظار موافقة الإدارة.':'⏳ Your application is under review by the administration.',
    '❌ تم رفض الطلب. يمكنك تعديل البيانات وإعادة التقديم.':'❌ Your application was rejected. You can update your details and apply again.',
    'يمكنك التقديم للحصول على أسعار الجملة.':'You can apply for wholesale pricing.',
    'جارٍ تحميل طلباتك...':'Loading your orders...','يرجى تسجيل الدخول لعرض طلباتك.':'Please log in to view your orders.',
    'لا توجد طلبات سابقة حتى الآن.':'There are no previous orders yet.','طلب جديد':'New Order','قيد الانتظار':'Pending',
    'قيد التجهيز':'Preparing','مكتمل':'Completed','ملغي':'Cancelled','تعذر تحميل الطلب.':'Could not load the order.',
    'لا يمكن تعديل هذا الطلب.':'This order cannot be edited.','اختر منتجاً وأدخل كمية صحيحة.':'Select a product and enter a valid quantity.',
    'المنتج غير متوفر.':'Product unavailable.','تعذر العثور على المنتجات.':'Could not find products.',
    'تأكد من صحة الكميات.':'Please check the quantities.','هل تريد إلغاء الطلب بالكامل؟':'Do you want to cancel the entire order?',
    'لم يتم إلغاء الطلب. تحقق من صلاحيات التعديل أو حالة الطلب.':'The order was not cancelled. Check permissions or order status.',
    '✅ تم إلغاء الطلب بنجاح.':'✅ Order cancelled successfully.','✅ تم تعديل الطلب بنجاح!':'✅ Order updated successfully!',
    'يرجى تسجيل الدخول أولاً.':'Please log in first.','حسابك معتمد كتاجر جملة بالفعل، ولا يمكنك إرسال طلب جديد.':'Your wholesale account is already approved. You cannot submit another application.',
    '✅ تمت الموافقة على حسابك كتاجر جملة. لا يمكن تقديم طلب جديد.':'✅ Your wholesale account is approved. You cannot submit another application.',
    '✅ تم إرسال طلبك، وسيتم مراجعته من الإدارة.':'✅ Your application was submitted and will be reviewed by the administration.',
    'تعذر تسجيل الخروج: ':'Could not log out: ','تم تسجيل الخروج بنجاح.':'Logged out successfully.',
    'تعذر تحميل الفاتورة السابقة.':'Could not load the previous invoice.','جديد':'New',
    'اسمح بفتح النوافذ المنبثقة لإعادة طباعة الفاتورة.':'Allow pop-ups to reprint the invoice.',
    'الصنف عليه عرض':'This item is on offer','سعر الجملة':'Wholesale Price','كود 20%':'20% Code',
    'المنتج':'Product','سعر الوحدة':'Unit Price','الخصم':'Discount','حالة الطلب: ':'Order Status: ',
    'المجموع النهائي: ':'Grand Total: ','شكراً لثقتكم بنا ❤️':'Thank you for trusting us ❤️',
    'توزيعات عصام البطاينه':'Essam Al-Bataineh Distributions','للأدوات الكهربائية والإنارة':'Electrical Supplies & Lighting'
  };

  const placeholders = {
    'أدخل اسم المحل':'Enter store name','أدخل المدينة':'Enter city','الاسم الكامل':'Full name',
    'رقم الهاتف':'Phone number','أدخل بريدك الإلكتروني':'Enter your email address','أدخل كلمة المرور':'Enter your password',
    '6 أحرف على الأقل':'At least 6 characters','اكتب شو محتاج وارفق صور الأصناف، حتى لو مش موجودة بالمتجر.':'Describe what you need and attach item photos.',
    'ابحث عن منتج أو صنف...':'Search for a product or category...',
    'ابحث عن منتج أو صنف…':'Search for a product or category…',
    'اكتب اسمك':'Enter your name',
    'اسم المحل / الزبون التجاري':'Store name / business customer',
    'اسم الشخص المسؤول':'Contact person',
    'المنطقة أو عنوان التوصيل':'Area or delivery address',
    'ملاحظات إضافية (اختياري)':'Additional notes (optional)',
    'أدخل كود الخصم':'Enter discount code',
    'مثلاً: 5 قطع':'e.g. 5 pieces',
    'اكتب أسماء الأصناف والمواصفات المطلوبة...':'Enter item names and required specifications...',
    'أدخل اسمك الكامل':'Enter your full name',
    'أدخل رقم الهاتف':'Enter phone number',
    'أدخل اسم المحل':'Enter store name',
    'أدخل المدينة':'Enter city',
    'تعذر تحميل المنتجات. تأكد من إعداد صلاحيات المنتجات (RLS) ثم حدّث الصفحة.':'Could not load products. Check product permissions (RLS), then refresh the page.',
    'تعذر تحميل أسعار الجملة:':'Could not load wholesale prices:',
    'لا توجد أصناف حالياً':'No categories available right now.',
    'لا توجد منتجات ضمن التصنيفات حالياً.':'No products in these categories right now.',
    'ينتهي خلال: --:--:--':'Ends in: --:--:--',
    'أدخل كمية صحيحة لا تقل عن 1.':'Enter a valid quantity of at least 1.',
    'تعذر تحميل نقاط الولاء حالياً.':'Could not load loyalty points right now.',
    'تم التحقق من بيانات الدخول لكن حدث خطأ أثناء تحميل الحساب: ':'Your login was verified, but an error occurred while loading your account: ',
    'تعذر تحميل بيانات الحساب: ':'Could not load account details: ',
    'تعذر تحميل طلباتك: ':'Could not load your orders: ',
    'تعذر تحميل أصناف الطلبات: ':'Could not load order items: ',
    'تعذر تحميل الطلب.':'Could not load the order.',
    'لا يمكن تعديل هذا الطلب.':'This order cannot be edited.',
    'المنتج غير متوفر.':'Product unavailable.',
    'تعذر العثور على المنتجات.':'Could not find products.',
    'تأكد من صحة الكميات.':'Please check the quantities.',
    'تعذر إلغاء الطلب: ':'Could not cancel the order: ',
    'لم يتم إلغاء الطلب. تحقق من صلاحيات التعديل أو حالة الطلب.':'The order was not cancelled. Check edit permissions or order status.',
    'تعذر حفظ التعديلات: ':'Could not save changes: ',
    'تعذر التحقق من حالة حساب تاجر الجملة. حاول مرة أخرى.':'Could not verify wholesale account status. Please try again.',
    'تعذر إرسال الطلب: ':'Could not submit the request: ',
    'تعذر تسجيل الخروج: ':'Could not log out: ',
    'التاريخ: ':'Date: ',
    'الاسم:':'Name:',
    'الهاتف:':'Phone:',
    'العنوان:':'Address:',
    'المنتج':'Product',
    'سعر الوحدة':'Unit Price',
    'الخصم':'Discount',
    'الكمية':'Quantity',
    'السلة فارغة.':'Your cart is empty.',
    'أضف منتجات إلى السلة أولًا.':'Add products to your cart first.',
    'جارٍ تحميل طلباتك...':'Loading your orders...',
    'جارٍ إرسال الطلبية...':'Submitting your request...',
    'حاول مرة ثانية':'Try again',
    '© جميع الحقوق محفوظة':'© All rights reserved'
  };

  function translateText(value) {
    const trimmed = value.trim();
    if (!trimmed) return value;
    let translated = dict[trimmed];
    if (!translated) {
      let m = trimmed.match(/^خصم\s+(\d+(?:\.\d+)?)%$/);
      if (m) translated = 'Save ' + m[1] + '%';
      m = trimmed.match(/^خصومات تصل إلى\s*(.*)$/);
      if (!translated && m) translated = 'Discounts up to ' + m[1];
      m = trimmed.match(/^ينتهي خلال:\s*(.*)$/);
      if (!translated && m) translated = 'Ends in: ' + m[1];
      m = trimmed.match(/^خصم تقديري:\s*(.*)$/);
      if (!translated && m) translated = 'Estimated discount: ' + m[1];
      m = trimmed.match(/^تعذر تحميل الطلبات:\s*(.*)$/);
      if (!translated && m) translated = 'Could not load orders: ' + m[1];
      m = trimmed.match(/^تعذر إرسال الطلبية:\s*(.*)$/);
      if (!translated && m) translated = 'Could not submit request: ' + m[1];
    }
    return translated ? value.replace(trimmed, translated) : value;
  }

  function isProtected(node) {
    return !!node.parentElement?.closest('.product-card,.product-item,.category-card,.category-item,[data-product-name],[data-category-name],.product-name,.category-name');
  }

  function applyLanguage(lang) {
    lang = lang === 'en' ? 'en' : 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.body.classList.toggle('store-language-en', lang === 'en');
    document.body.classList.toggle('store-language-ar', lang === 'ar');

    if (lang === 'en') {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        if (!isProtected(node)) {
          if (node.__arOriginal === undefined) node.__arOriginal = node.nodeValue;
          const next = translateText(node.nodeValue);
          if (next !== node.nodeValue) node.nodeValue = next;
        }
      });
      document.querySelectorAll('input[placeholder],textarea[placeholder],button[aria-label],input[aria-label]').forEach(el => {
        const source = el.getAttribute('data-ar-placeholder') || el.getAttribute('placeholder');
        if (source && placeholders[source]) {
          if (!el.hasAttribute('data-ar-placeholder')) el.setAttribute('data-ar-placeholder', source);
          el.setAttribute('placeholder', placeholders[source]);
        }
        const aria = el.getAttribute('aria-label');
        if (aria && dict[aria]) {
          if (!el.hasAttribute('data-ar-aria')) el.setAttribute('data-ar-aria', aria);
          el.setAttribute('aria-label', dict[aria]);
        }
      });
    } else {
      document.querySelectorAll('[data-ar-placeholder]').forEach(el => el.setAttribute('placeholder',el.getAttribute('data-ar-placeholder')));
      document.querySelectorAll('[data-ar-aria]').forEach(el => el.setAttribute('aria-label',el.getAttribute('data-ar-aria')));
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        const original = node.__arOriginal;
        if (original !== undefined) node.nodeValue = original;
      });
    }

    document.querySelectorAll('#accountLanguageSelect').forEach(el => el.value = lang);
    localStorage.setItem(KEY, lang);
  }

  // Save original text lazily before first translation so Arabic can be restored.
  const originalSetter = window.MutationObserver;
  const observer = new originalSetter(records => {
    const lang = localStorage.getItem(KEY) || 'ar';
    if (lang !== 'en') return;
    records.forEach(record => {
      record.addedNodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE && !isProtected(node)) {
          const next = translateText(node.nodeValue);
          if (next !== node.nodeValue) {
            if (node.__arOriginal === undefined) node.__arOriginal = node.nodeValue;
            node.nodeValue = next;
          }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const n = walker.currentNode;
            if (!isProtected(n)) {
              const next = translateText(n.nodeValue);
              if (next !== n.nodeValue) {
                if (n.__arOriginal === undefined) n.__arOriginal = n.nodeValue;
                n.nodeValue = next;
              }
            }
          }
        }
      });
    });
  });
  observer.observe(document.body, {childList:true,subtree:true});

  document.addEventListener('change', e => {
    if (e.target?.id === 'accountLanguageSelect') applyLanguage(e.target.value);
  });

  document.addEventListener('DOMContentLoaded', () => applyLanguage(localStorage.getItem(KEY) || 'ar'));
  if (document.readyState !== 'loading') applyLanguage(localStorage.getItem(KEY) || 'ar');
  window.setStoreLanguage = applyLanguage;
})();