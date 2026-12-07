# تجهيز الصفحات في GoHighLevel
1. أنشئ صفحة Template جديدة في Website Builder، وضع فيها عنصر Custom Code بعرض كامل ومن غير Padding للقسم.
2. انسخ محتوى الملف المناسب من `snippets/` والصقه داخل عنصر Custom Code.
3. اضبط مسار الصفحة وعنوان SEO والوصف من `seo.csv`، ثم احفظ الصفحة.
4. لإضافة ملحق جديد، انسخ صفحة Template، حدّث المسار وSEO، والصق snippet الملحق الجديد.
5. ارفع `vx.css` و`vx.js` و`extras-index.json` ومجلد `files/` إلى مجلد assets على الاستضافة، مع الحفاظ على نفس المسارات.
6. لازم تضبط `asset_base` في `data/site.json` قبل الbuild النهائي.