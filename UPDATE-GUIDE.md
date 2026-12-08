# إزاي تحدّث مكتبة الملحقات (resources.ahmedabdou.net)

## الفكرة في سطرين
- المحتوى كله (النصوص، البرومبتات، الـ PDFs، الفيديوهات) موجود هنا في الفولدر ده، وبيترفع على GitHub.
- صفحات GHL فاضية، وفيها بس سطر بيجيب المحتوى من GitHub. يعني **أي تعديل في ملحق موجود ما بيحتاجش تفتح GHL خالص**.

---

## 1) تعديل ملحق موجود (نص، برومبت، PDF، لينك فيديو)
1. عدّل الملحق في `data/extras.json`، أو بدّل ملف الـ PDF في `files/` بنفس الاسم.
2. شغّل الأوامر دي في PowerShell (من فولدر الموقع):
   ```powershell
   cd "E:\كـــــورس كتابــــة الرسائــل\GHL\Resources-Library\site"
   node src/build.mjs
   git add -A; git commit -m "update"; git push
   ```
3. GitHub بياخد حوالي دقيقة ينشر، وبعدها الكاش لحد 10 دقايق. يعني خلال ربع ساعة بالكتير التعديل بيظهر على الموقع، من غير ما تلمس GHL.

## 2) ملحق جديد لفيديو جديد
1. **المحتوى:** ضيف ملحق جديد في `data/extras.json`، وأسهل طريقة إنك تنسخ ملحق قريب منه وتعدّل فيه:
   - `slug`: اسم الصفحة بالإنجليزي (مثلًا `zotero-tips`). ده هيبقى اللينك: `resources.ahmedabdou.net/zotero-tips`
   - `status`: `"published"`
   - `published_at`: تاريخ النهارده
   - `video_url`: لينك الريل من فيسبوك (`https://www.facebook.com/reel/<id>/`)
   - حط الـ PDF في `files/`، واكتب اسمه في `downloads`
2. شغّل `node src/fetch-thumbs.mjs`، وده بيجيب فريم من الفيديو يظهر على الكارت وفي صفحة الملحق. وبعدين `node src/build.mjs` (لازم يطلع `Missing files: none`)، وبعدين `git push`.
3. **في GHL** (مرة واحدة لكل ملحق جديد، دقيقتين):
   - Sites ← Funnels ← **Video Extras Library** ← **Add new step**
   - الاسم والـ Path = نفس الـ `slug` بالظبط
   - افتح الـ step ← **Create from blank** ← من Quick Add اكتب `code` واسحب عنصر **Code** للصفحة (ماتكتبش فيه حاجة)
   - أيقونة **SEO** في الشريط اللي فوق ← Content ← اكتب Title وDescription (هتلاقيهم جاهزين في `ghl/seo.csv`). ده اللي بيظهر لما حد يشارك اللينك على فيسبوك أو واتساب.
   - اضغط **Save** الأول، وبعدين **Publish** (لو عملت Publish من غير Save، العنوان مش هيظهر لما حد يشارك اللينك)
   - لو GHL رفض الـ Path وقال "reserved path": فيه كلمات محجوزة زي `search` و`chrome`. غيّر الـ `slug` في `data/extras.json` (واسم صورته في `src/thumbs`)، واعمل build وpush، وبعدين جرّب تاني.
   - ملحق من غير فيديو (زي إضافات المتصفح): سيب `video_url` فاضي `""`، والصفحة هتطلع من غير فيديو عادي.
4. الملحق هيظهر لوحده في الصفحة الرئيسية `/video-extras`، لأنها بتتحدث أوتوماتيك.

## 3) إخفاء ملحق (زي PDF24 دلوقتي)
- غيّر `status` لـ `"draft"`، وبعدين build وpush.
- علشان ترجّعه: خليه `"published"`، وحط له `video_url`، وbuild وpush، وبعدين اعمل له step في GHL زي خطوة 2.3 (PDF24 لسه ملوش step).

## ملاحظات
- **ماتمسحش** كود الـ Body في إعدادات الـ funnel (Settings ← Tracking code ← Body). هو السطر اللي بيشغّل كل الصفحات.
- لو صفحة ظهرت فاضية، استنى 10 دقايق (كاش GitHub)، أو اعمل Ctrl+F5.
- أو ببساطة: ابعتلي لينك الريل والملف، وأنا هعمل الخطوات دي كلها.
