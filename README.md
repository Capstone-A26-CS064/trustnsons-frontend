# Trust & Sons — Frontend Web Application

Antarmuka web (*decoupled frontend*) untuk proyek Capstone **Integrasi Katalog Digital dan Manajemen Stok Terpusat untuk Meningkatkan Efisiensi Transaksi Trust & Sons** oleh **Tim A26-CS064** (Asah 2026 led by Dicoding supported by GoTo).

## Deskripsi Singkat Proyek

Trust & Sons adalah UMKM fesyen lokal yang sebelumnya mengelola katalog, pencatatan pesanan, dan pembaruan stok secara manual melalui media sosial, WhatsApp, dan spreadsheet. Aplikasi frontend ini menyediakan pengalaman belanja modern bagi pelanggan sekaligus portal operasional terpusat bagi admin—terintegrasi dengan REST API backend, layanan AI (*AI Size Advisor* & *AI Mockup Generator*), serta analitik penjualan per batch dari tim Data Science.

### Fitur Utama

**Sisi Pelanggan**
- **Beranda & Katalog Produk:** Tampilan *hero slider*, *lookbook*, sorotan produk terlaris & terbaru, serta katalog dengan filter pencarian.
- **Detail Produk Interaktif:** Pratinjau foto produk depan–belakang (*3D flip*), *Size Guide*, informasi stok per ukuran secara *real-time*, dan **AI Size Advisor** untuk rekomendasi ukuran berdasarkan tinggi & berat badan.
- **Keranjang & Checkout WhatsApp:** Pengelolaan keranjang belanja, pemilihan titik lokasi pengiriman (*location picker map*), dan pengiriman rincian pesanan langsung ke WhatsApp admin.
- **Pelacakan Pesanan & Autentikasi:** Halaman login/registrasi pelanggan, daftar *Pesanan Saya*, serta detail pesanan lengkap dengan *stepper* 4 tahap (*Dipesan → Dibayar → Dikirim → Selesai*) dan fitur salin nomor resi.

**Sisi Admin (`/admin`)**
- **Portal Login Terproteksi:** Autentikasi khusus admin menggunakan token JWT.
- **Dasbor Analitik Bisnis:** Visualisasi performa penjualan antar batch, distribusi ukuran & warna, *heatmap* kombinasi ukuran–warna, tingkat pesanan belum diambil, serta ekspor data CSV.
- **Manajemen Pesanan:** Pencatatan pesanan manual, input ongkos kirim & kirim tagihan via WhatsApp, konfirmasi pembayaran (pemotongan stok otomatis di backend), dan pembaruan nomor resi.
- **Manajemen Produk & Stok:** Tambah, ubah, dan arsipkan produk beserta pengaturan stok per varian ukuran.
- **AI Mockup Generator:** Unggah foto produk mentah untuk menghasilkan foto katalog polos secara otomatis melalui layanan Generative AI.
- **Pengaturan Media Beranda:** Pengelolaan gambar *hero*, *lookbook*, dan *banner* langsung dari portal admin.

---

## Teknologi yang Digunakan

- **Framework & Bundler:** React + Vite
- **Styling & Ikon:** Tailwind CSS, Lucide React
- **Routing:** React Router DOM
- **Integrasi API:** REST API Client (`src/utils/api.js`, `orderApi.js`, `productApi.js`)

---

## Struktur Proyek

```text
trustnsons-frontend/
├── public/
│   └── images/
│       ├── products/          # Aset foto produk katalog (depan & belakang)
│       └── shoot/             # Aset foto hero, banner, dan lookbook
├── src/
│   ├── components/
│   │   ├── admin/             # Grafik analitik, modal pesanan/ongkir/produk, proteksi rute admin
│   │   ├── common/            # AI Size Advisor modal, kartu produk, peta lokasi, brand logo
│   │   └── layout/            # CustomerLayout, AdminLayout, Footer
│   ├── context/               # AuthContext, CartContext, OrderContext
│   ├── data/                  # Data referensi & size chart produk
│   ├── pages/
│   │   ├── admin/             # AdminLogin, Dashboard, Orders, Products, MockupGenerator, HomeMedia
│   │   └── customer/          # Home, Catalog, ProductDetail, Cart, Checkout, Orders, OrderDetail, Auth
│   ├── utils/                 # Klien API, logika analitik batch, helper format & storage media
│   ├── App.jsx
│   └── main.jsx
├── .env.example               # Template variabel environment
├── .gitignore
├── index.html
├── package.json
└── vite.config.js
```

---

## Petunjuk Setup Environment

### 1. Prasyarat
- **Node.js** versi 18 atau lebih baru
- **npm** (terpasang otomatis bersama Node.js)

### 2. Clone Repositori & Instalasi Dependensi
```bash
git clone [https://github.com/Capstone-A26-CS064/trustnsons-frontend.git](https://github.com/Capstone-A26-CS064/trustnsons-frontend.git)
cd trustnsons-frontend
npm install
```

### 3. Konfigurasi Variabel Environment (`.env`)
Salin file template `.env.example` menjadi `.env` di direktori utama (*root*) proyek:

```bash
# macOS / Linux
cp .env.example .env

# Windows (Command Prompt)
copy .env.example .env
```

Kemudian sesuaikan nilainya di file `.env` (jangan mengunggah file `.env` berisi kredensial sensitif ke repositori):

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_ADMIN_WA=6281234567890
```

> **Catatan:** Pastikan nama variabel di atas sesuai dengan isi `.env.example` pada repositori. Seluruh komunikasi ke layanan AI diproksi melalui **Backend Express API** sehingga tidak ada API key AI yang disimpan di sisi frontend.

---

## Tautan Repositori Terkait & Model AI

Aplikasi frontend ini merupakan bagian dari ekosistem sistem Trust & Sons yang terdiri dari 4 repositori:

- **Frontend (Repo ini):** https://github.com/Capstone-A26-CS064/trustnsons-frontend
- **Backend API (Express & Database):** https://github.com/Capstone-A26-CS064/trustnsons-backend
- **AI Service (FastAPI — Size Advisor & Mockup Generator):** https://github.com/Capstone-A26-CS064/trustnsons-ai-service
- **Data Science (Analisis & Dashboard Penjualan):** https://github.com/Capstone-A26-CS064/trustnsons-data-science

### Tautan Model Machine Learning (Google Drive)
Model Machine Learning (*AI Size Advisor* — format `.joblib`) di-load oleh layanan `trustnsons-ai-service` dan dapat diunduh melalui tautan berikut (akses *Viewer* telah diberikan kepada `capstone@student.devacademy.id`):

- **Unduh Model AI (Google Drive):** `[TEMPEL_LINK_GOOGLE_DRIVE_MODEL_AI_DI_SINI]`
- **Panduan Memuat Model & Detail Evaluasi ML:** Lihat dokumentasi lengkap pada repositori `trustnsons-ai-service` (`README.md` dan folder `docs/`).

---

## Cara Menjalankan Aplikasi

1. Pastikan layanan **Backend (`trustnsons-backend`)** dan **AI Service (`trustnsons-ai-service`)** sudah berjalan, atau arahkan URL API pada `.env` ke alamat server yang sudah di-*deploy*.
2. Jalankan server *development* frontend:
   ```bash
   npm run dev
   ```
3. Buka aplikasi di browser melalui alamat yang muncul di terminal (secara default `http://localhost:5173`).

### Perintah Tambahan
- **Build untuk Produksi:**
  ```bash
  npm run build
  ```
- **Pratinjau Hasil Build Produksi:**
  ```bash
  npm run preview
  ```
- **Linting Kode:**
  ```bash
  npm run lint
  ```
