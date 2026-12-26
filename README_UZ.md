# TEZKOR CHINA — Vercel + Supabase Ishga Tushirish Qo'llanmasi

Bu loyiha dasturchilik tajribasisiz ham oson ishga tushirish uchun tayyorlangan.

## 1-qadam: Supabase bazasini sozlash
1. [supabase.com](https://supabase.com) saytida yangi loyiha yarating.
2. Chap menyudan **SQL Editor** bo'limiga kiring va `supabase/schema.sql` faylidagi barcha kodni joylashtirib **Run** tugmasini bosing.
3. **Settings -> API** bo'limidan quyidagi 2 ta qiymatni nusxalab oling:
   - `Project URL` (`SUPABASE_URL`)
   - `service_role` kaliti (`SUPABASE_SERVICE_ROLE_KEY`)

## 2-qadam: Vercel'ga yuklash
1. Ushbu papkani GitHub'ga yuklang.
2. [vercel.com](https://vercel.com) saytida **Add New Project** -> GitHub repozitoriyangizni tanlang.
3. **Environment Variables** bo'limiga quyidagilarni kiriting:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_LOGIN` (masalan: `admin`)
   - `ADMIN_PASSWORD` (o'zingiz o'ylagan kuchli parol)
   - `SESSION_SECRET` (kamida 32 ta tasodifiy belgi)
4. **Deploy** tugmasini bosing!

## Sahifalar
- `/` — Asosiy Market platforma (yulduzli Canvas kirish + ochiladigan posilka qutisi + katalog + savatcha + ro'yxatdan o'tish + tracking)
- `/admin` — Himoyalangan Admin panel (login/parol serverda `process.env` orqali tekshiriladi)
