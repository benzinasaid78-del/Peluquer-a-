# نظام الحجوزات وبطاقة الولاء — المرحلة 1

## التشغيل من الهاتف
1. **Firebase** (console.firebase.google.com)
   - أنشئ مشروعاً جديداً.
   - Authentication ← Sign-in method ← فعّل Email/Password.
   - Firestore Database ← Create database ← منطقة أوروبية ← Production mode.
   - Firestore ← Rules ← الصق محتوى `firestore.rules` ثم Publish.
   - Project settings ← أضف تطبيق Web وانسخ القيم.
2. **GitHub**: ارفع الملفات بنفس المسارات.
3. **Vercel**: Add New Project ← اختر المستودع، وأضف المتغيرات الأربعة
   الموجودة في `.env.example` ثم Deploy.

## ما يجب اختباره
- إنشاء حساب، ثم إنشاء محل، وظهور رابطه.
- إضافة خدمة وتعديلها وحذفها.
- إضافة موظف.
- حفظ أوقات العمل بفترتين، ثم تحديث الصفحة.
- إدخال فترتين متداخلتين: يجب أن تظهر رسالة خطأ.
- إضافة عطلة.
- حساب ثانٍ لا يرى أي شيء من بيانات الأول، واسم المحل المكرر مرفوض.

## بنية Firestore
| المجموعة | معرّف المستند | الحقول |
|---|---|---|
| shops | uid المالك | name, slug, timezone, minNoticeMinutes, cancelLimitHours |
| slugs | الرابط | shopId (لمنع تكرار الروابط) |
| services | تلقائي | name, priceCents, durationMin |
| staff | تلقائي | name |
| openingHours | uid المالك | days |
| closures | تلقائي | from, to, reason |

كل المستندات تحمل `shopId`. المجموعات bookings وclients وloyaltyCards
وloyaltyStamps وreminders تُضاف في مراحلها، وهي مغلقة حالياً.
