# Dishari • Cloudflare Free competition build

এই কপি এখনও live হিসেবে যাচাই করা হয়নি। পুরোনো PHP project, MySQL ও backup অক্ষত রাখো। এখানে কেবল ডেমো ডেটা ও ডাকনাম ব্যবহার করো।

## Dishari v8 আপডেট

আগের dishari-os project-এ DB ও AI bindings অপরিবর্তিত রাখো। Dishari-Cloudflare-v8.zip নতুন ফোল্ডারে extract করে _worker.js ও index.html যেখানে আছে সেখানে CMD খুলে চালাও।

    npx wrangler@4.173.1 pages deploy . --project-name dishari-os --branch main

প্রথম API অনুরোধে নতুন টেবিল তৈরি হবে। পুরোনো accounts রাখার জন্য একই DB ব্যবহার করো। শিক্ষক কাজ প্রকাশ করে শুধু কাজের কোড শিক্ষার্থীকে দেবেন। শিক্ষার্থী কোড দিয়ে উত্তর জমা দেবে। শিক্ষক মতামত দিলে শিক্ষার্থী নিজের কাজের তালিকায় দেখতে পাবে। আবার জমা দিতে বললে একই কোড ব্যবহার করবে।

## v8 ব্যবহারের নিয়ম

- Home → আপনার ভূমিকা বেছে নিন অথবা সরাসরি /login/ থেকে শিক্ষার্থী, শিক্ষক, অভিভাবক, নিয়োগকর্তা বা প্রশাসক বেছে নিন। আগের ৩২ অক্ষরের চাবি চলবে। ‘মনে রাখুন’ অপশন শুধু ভূমিকা রাখে। ডেমো পরিচয়ে অন্যের অ্যাকাউন্টে প্রবেশ, SMS reset ও SSO নেই।
- শিক্ষার্থী → আমার অর্জন → অভিভাবকের রিপোর্ট → চাবি তৈরি করো। চাবি একবার দেখা যাবে। এটি যার কাছে থাকবে সে ৭ দিন রিপোর্ট দেখতে পারবে। শিক্ষার্থীর মূল চাবি দেবেন না।
- অভিভাবক → প্রাপ্ত চাবি দিয়ে প্রবেশ। গত ৭ দিনের জমা দেওয়া উত্তর, গৃহীত ও সংশোধনযোগ্য কাজের সংখ্যা, সফল অনুশীলনের বিষয় এবং শিক্ষার্থীর ডাকনাম দেখা যাবে। মূল্যায়নের হিসাব জমা দেওয়ার তারিখভিত্তিক। অভিভাবক উত্তর, মন্তব্য, যোগাযোগ বা চ্যাট দেখতে পারবেন না। শিক্ষার্থী 'দেখা বন্ধ করো' চাপলে বা নতুন চাবি তৈরি করলে আগের চাবি ও সংশ্লিষ্ট সেশন আর রিপোর্ট আনতে পারবে না। আগে খোলা বা প্রিন্ট করা কপি ফেরত নেওয়া যায় না।


- GitHub V2-এর পেজগুলোর ধারণা Cloudflare v6-এ যুক্ত করা হয়েছে। GitHub Pages-এ এই Worker বা D1 চলবে না। পুরোনো database-এর backup রাখো। প্রথম API call-এ নতুন টেবিল যোগ হয়। আগের DB binding বদলাবে না।
- Student → আজকের কাজ → কাজের কোড। অনুশীলনে ৬টি ছোট কুইজ। AI শিক্ষক অংশে ছবি থেকে লেখা তোলার পর মিলিয়ে নাও। হাতের লেখা ও সূত্রে ভুল হতে পারে। আমার অর্জন থেকে ৭ দিনের রিপোর্ট, QR-সহ গৃহীত কাজ প্রিন্ট ও শিক্ষাধারা নির্বাচন করা যায়। QR-এ শুধু কাজের ID। এটি সনদ প্রদানকারী প্রতিষ্ঠানের সার্টিফিকেট নয়।
- Teacher → নতুন কাজ → বিষয় ও শিরোনাম লিখে CQ অথবা পাঠ পরিকল্পনা। AI-এর লেখা আগে যাচাই করো। পরিকল্পনা কপি বা প্রিন্ট করা যায়। শিক্ষার্থী কেবল প্রকাশিত প্রশ্ন পাবে। জমা পড়া উত্তর দেখে সিদ্ধান্ত নাও। সংশোধনের কারণ লিখলে রিপোর্টে যোগ হবে। চলমান কাজ → আবার অনুশীলন দিন থেকে আগের জমাদাতাদের প্রশ্ন পাঠাও। একই শিক্ষার্থী একাধিকবার জমা দিলেও একবার পাবে।
- Employer → বিষয়, প্রার্থী আইডি, শিক্ষাধারা অথবা অনুমতি দিয়ে খুঁজুন। নিজের অনুমোদিত প্রতিষ্ঠানের নাম ব্যবহার করুন। গৃহীত কাজের শিরোনাম, বিষয়, আইডি ও ঐচ্ছিক শিক্ষাধারা অনুমোদিত নিয়োগকর্তা দেখতে পান। কোনো ব্যক্তিগত তথ্য শিরোনামে দেবেন না। শিক্ষার্থী রাজি হলে ডাকনাম, সংশ্লিষ্ট উত্তর ও চ্যাট দেখা যায়। না বললে বা অনুমতি তুলে নিলে ওই অনুরোধ বন্ধ হয়। পুরোনো বার্তা ডেটাবেসে থেকে যায়। আগে দেখা তথ্য ফেরত নেওয়া যায় না। নতুন বার্তা ও কাজ দেখতে আপডেট চাপুন। বার্তা স্বয়ংক্রিয়ভাবে পর্যবেক্ষণ করা হয় না। পরীক্ষায় ডাকনাম ও কাল্পনিক তথ্য ব্যবহার করুন।
- AI-এর জন্য Cloudflare AI binding দরকার। বাস্তব AI এর নির্ভুলতা ও live account পরীক্ষা করা হয়নি। অফলাইন পাঠ দুটি। Career পরামর্শ অনুশীলনভিত্তিক। স্থায়ী Parent account, Co-op League, আনুষ্ঠানিক viva বা চাকরির স্কোর নেই।

## শুধু নতুন project-এর জন্য

1. https://dash.cloudflare.com/ এ সঠিক account বেছে Workers & Pages plan **Workers Free** এবং Billing / Subscriptions যাচাই করো। নিজের domain-এর Free badge যথেষ্ট নয়। Pages, D1 ও Workers AI খোলা যায় কি না দেখো। কোনো payment, upgrade বা card চাইলে থামো। Account-এর অন্য project-ও একই দৈনিক quota ব্যবহার করতে পারে।
2. Storage & Databases → D1 SQL Database থেকে একটি একেবারে খালি database তৈরি করো। নাম দাও dishari-study। পুরোনো database ব্যবহার কোরো না।
3. Workers & Pages → Create application → Pages। নতুন project-এর জন্য উপরের Wrangler command-এ নিজের project নাম ব্যবহার করো। Source ZIP, PHP folder বা MySQL dump upload কোরো না। প্রকাশ করলে সাইট public হবে।
4. Pages project → Settings → Bindings → Production। D1 database binding-এর নাম DB দিয়ে নতুন database বেছে নাও। Workers AI binding-এর নাম AI দাও। Save করে একই upload ZIP দিয়ে নতুন production deployment করো। Preview-তে production DB যুক্ত কোরো না। প্রথম API call-এ টেবিল তৈরি হয়। ভুল binding হলে static homepage খুললেও login কাজ করবে না।
5. Cloudflare দেওয়া HTTPS pages.dev link খোলো। Choose role থেকে Student → Register। ডাকনাম দাও। পরের পর্দায় private sign-in key একবারই দেখা যায়। password manager-এ রাখো, চ্যাটে পাঠাবে না। Saved চাপো। Sign out করে একই role ও key দিয়ে আবার ঢোকো। এই ডেমোতে reset নেই।
6. Teacher ও Employer-এর জন্য আলাদা browser profile-এ নিবন্ধন করো। Admin বানাতে নিজের জন্য আলাদা, অব্যবহৃত student account খুলে key রাখো। D1 Console-এ SELECT id,name,role FROM users; দিয়ে যাচাই করো। একই ডাকনাম একাধিক হতে পারে। নিজের ID নিশ্চিত না হলে update কোরো না। প্রথমে একা যখন কেবল নিজের একটি account আছে তখন করাই সহজ। অন্যের account promote কোরো না।

    UPDATE users SET role='admin',approved=1 WHERE id='YOUR_CONFIRMED_ID' AND role='student';

Admin role দিয়ে আগের key ব্যবহার করো। শিক্ষক ও নিয়োগকর্তার ID আলাদাভাবে মিলিয়ে approve করো। Cells ও Wax অনুশীলন অনুমোদিত সব শিক্ষক দেখতে পান। কোড দিয়ে জমা পড়া উত্তর শুধু সংশ্লিষ্ট শিক্ষক দেখেন। কোনো প্রতিষ্ঠানের বাস্তব তথ্য ব্যবহার কোরো না।

## Live verification

- মোবাইল ও desktop-এ CSS, roles, ভাষা, dark mode, register/login/logout ও refresh দেখো। অন্য device থেকে মূল laptop বন্ধ রেখে link খোলো।
- প্রশ্ন দাও “জীবকোষ কী?”। উত্তরের যথার্থতা যাচাই করো। বাংলা ও ইংরেজি ছবি থেকে OCR করে ভুল ঠিক করার পরই AI-কে পাঠাও। ভিডিওতে লেখা ও WebM download পরীক্ষা করো।
- Student কাজ জমা দেবে। Teacher feedback দিয়ে pass করবেন। Employer verified ID ও বিষয় দেখবেন। Request access → Student Allow → Employer refresh → Student Withdraw → Employer refresh। শেষে নাম ও লেখা দুটোই অদৃশ্য হতে হবে। আগের কপি মুছে যায় না।
- Source folder-এ Node 24 দিয়ে node test.mjs https://YOUR-PROJECT.pages.dev চালালে demo account/answer তৈরি হয় এবং একটি live AI request যায়। এই test role approval, OCR ও video আলাদাভাবে যাচাই করে না। কোনো quota error হলে সফল ধরে নিও না।

## Limits and scope

- Workers Free only. Pages static files and a Pages advanced-mode Worker for /api/*, D1, Workers AI via AI.run with @cf/mistralai/mistral-small-3.1-24b-instruct and one retry with @cf/ibm-granite/granite-4.0-h-micro only on retirement code 5028. No Ollama host, external paid fallback, account upgrade, card, custom domain or billing API in the code. Free-plan enforcement is at Cloudflare. The app cannot read your subscription or protect a later paid upgrade. Free quota exhaustion can stop sign-in, data or AI until reset. No uptime guarantee.
- Checked 14 Dec 2026. Pages 500 builds/month. Workers 100,000 dynamic requests/day, 10 ms CPU/request. D1 5 million rows read/day, 100,000 rows written/day, 5 GB total. AI 10,000 neurons/day. Daily quotas reset at UTC midnight (06:00 Bangladesh). Check current limits before deploying. Counters consume D1 writes. Storage does not reset daily. Monitor it and remove expired counter data as needed.
- Additional caps are 10 AI attempts per approved student or teacher per UTC day, 100 per installation/day, 900 input characters and 650 output tokens per call. Failed calls may count. Neurons vary with tokens. AI failure leaves offline reading available. Auth limited to 30 attempts per IP per 15-minute window. Sessions last eight hours. Authentication uses a server-generated random bearer key stored as a SHA-256 digest, plus secure HTTP-only cookies. No email verification or recovery.
- Only the original two short bilingual lessons, cells and wax, are included. General AI answers can be wrong. No full-book retrieval, source verification, Ollama, E5, BKT, team quests, school isolation, parent accounts, job listings or old account import. Skill IDs verify an approved exercise only. Employers receive alias and text after consent, never contact details. This is a reduced competition prototype, not a certified credential service.
- Existing visual assets, themes and home language picker retained. Portal is mainly Bangla/English with some English-only controls. Secondary translations are partial. OCR runs locally with Tesseract.js (ben+eng, about 8 MB on first use), printed pages only. Images stay on device. Submitted text goes to Cloudflare.  Use Chrome/Edge. No server-side media storage.
- Keep assets and license notices. OCR uses tesseract.js, tesseract.js-core and traineddata from @tesseract.js-data. Review their licenses and the model terms before wider distribution.

## Rebuild and local tests

Node 24, npm ci, npm run build, npm run dev. In another terminal run npm test, node roles.mjs and node quota-test.mjs, node upgrade-test.mjs. Use an isolated test folder. roles.mjs promotes a disposable local fixture in Wrangler's local SQLite store. quota-test.mjs uses a mock AI. Optional browser-test.py requires Playwright Chromium, Pillow and DejaVuSans.ttf. Local wrangler.json has a fake D1 ID and no remote AI. The optional production.template.json requires the real ID and project name before CLI deployment. Dashboard upload does not use this template. Zip the contents of dist directly, including _worker.js and _routes.json.

https://developers.cloudflare.com/pages/get-started/direct-upload/
https://developers.cloudflare.com/pages/functions/bindings/
https://developers.cloudflare.com/pages/platform/limits/
https://developers.cloudflare.com/workers/platform/pricing/
https://developers.cloudflare.com/d1/platform/pricing/
https://developers.cloudflare.com/workers-ai/platform/pricing/
https://developers.cloudflare.com/workers-ai/models/mistral-small-3.1-24b-instruct/
