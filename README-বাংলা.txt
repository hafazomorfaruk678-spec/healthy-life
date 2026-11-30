হেলদি লাইফ ওয়েবসাইট — সেটআপ নির্দেশিকা

এই প্যাকেজে আছে:
- index.html: কাস্টমারদের ওয়েবসাইট
- admin.html: পণ্য ও ক্যাটাগরি পরিচালনার অ্যাডমিন প্যানেল
- styles.css: ডিজাইন
- app.js / admin.js: ওয়েবসাইটের কাজ
- config.example.js: Supabase সংযোগের নমুনা
- schema.sql: প্রয়োজনীয় ডেটাবেস টেবিল ও নিরাপত্তা নীতি

১) Supabase ডেটাবেস তৈরি
- Supabase Dashboard > SQL Editor খুলুন।
- schema.sql-এর সব SQL কপি করে Run করুন।
- এই প্যাকেজের টেবিলের নাম: categories, products, banners।
- CSV Import করার প্রয়োজন নেই; অ্যাডমিন প্যানেল থেকেই পণ্য যোগ করতে পারবেন।

২) অ্যাডমিন অ্যাকাউন্ট
- Supabase Dashboard > Authentication > Users থেকে নিজের ইমেইল দিয়ে একজন user তৈরি করুন।
- ওই user-এর app_metadata-তে role: admin সেট করতে হবে। এটি Dashboard-এর user details / Edit user metadata থেকে করুন:
  {"role":"admin"}
- user_metadata নয়, app_metadata ব্যবহার করুন। কাউকে নিজের অ্যাকাউন্টে সাইন আপ করতে দেবেন না।

৩) ছবি আপলোডের জন্য Storage
- Supabase > Storage > New bucket
- নাম: product-images
- Public bucket চালু করুন।
- Storage policies-এ Public SELECT এবং শুধু admin role-এর INSERT/UPDATE/DELETE policy দিন।
- Storage policy-তেও JWT app_metadata role = admin যাচাই করতে হবে।

৪) ওয়েবসাইটে Supabase যুক্ত করা
- config.example.js ফাইলটি কপি করে config.js নামে রাখুন।
- Supabase Project Settings > API থেকে Project URL এবং anon/public key কপি করুন।
- config.js-এ YOUR-PROJECT ও YOUR_SUPABASE_ANON_KEY-এর জায়গায় বসান।
- WhatsApp নম্বরটি 8801971806789 ফরম্যাটে আছে (বাংলাদেশের 01971-806789)।
- service_role key কখনো config.js বা ওয়েবসাইটে দেবেন না।

৫) চালানো ও অনলাইনে প্রকাশ
- সব ফাইল একই ফোল্ডারে রাখুন।
- index.html খুলে ওয়েবসাইট দেখুন। Supabase সংযোগের আগে নমুনা পণ্য দেখা যাবে।
- অনলাইনে প্রকাশ করতে Netlify / Vercel / GitHub Pages-এ ফোল্ডারটি deploy করুন।
- config.js-ও deploy করা আছে কি না নিশ্চিত করুন।

৬) অ্যাডমিন ব্যবহার
- your-site/admin.html খুলুন।
- অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।
- পণ্যের নাম, দাম, ক্যাটাগরি, বিবরণ ও ছবি দিয়ে Save করুন।
- কাস্টমার পণ্যের Order বাটনে চাপলে WhatsApp-এ অর্ডার বার্তা তৈরি হবে।

গুরুত্বপূর্ণ:
- এটি একটি প্রাথমিক ওয়েবসাইট স্টার্টার। অনলাইনে চালুর আগে Supabase SQL, Storage policies, Admin role এবং config.js ঠিকভাবে সেটআপ করতে হবে।
- Supabase Project URL ও anon/public key frontend-এ ব্যবহার করা যায়; service_role key কখনো প্রকাশ করবেন না।
- অর্ডার এই সংস্করণে WhatsApp-এ যায়; ডেটাবেসে অর্ডার সংরক্ষণ হয় না।
- Banners টেবিল তৈরি আছে, কিন্তু এই প্রাথমিক সংস্করণের অ্যাডমিন প্যানেলে ব্যানার এডিটর এখনো যোগ করা হয়নি।
