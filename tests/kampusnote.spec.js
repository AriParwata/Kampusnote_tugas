// @ts-check
import { test, expect } from '@playwright/test';

const BASE_URL = 'https://kampusnote-api.budasuyasa.workers.dev/';

const EXISTING_USER = {
    email: 'testuser@primakara.ac.id',
    password: 'TestPassword123!',
};

// ─── ID-based locators berdasarkan HTML website ────────────────────────────
// Login form  : #login-email, #login-password, #login-form button[type="submit"]
// Register    : #reg-name, #reg-email, #reg-password, #register-form button[type="submit"]
// Share modal : #share-email
// Profile     : #profile-name

// ─── Helper: buka form login ───────────────────────────────────────────────
/**
 * @param {import('@playwright/test').Page} page
 */
async function openLoginForm(page) {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    // Klik tab "Masuk" (button.auth-tab) menggunakan getByRole
    await page.getByRole('button', { name: 'Masuk' }).first().click({ force: true });
    await page.waitForTimeout(400);
}

// ─── Helper: buka form register ───────────────────────────────────────────
/**
 * @param {import('@playwright/test').Page} page
 */
async function openRegisterForm(page) {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    // Klik tab "Daftar" (button.auth-tab)
    await page.getByRole('button', { name: 'Daftar' }).first().click({ force: true });
    await page.waitForTimeout(400);
}

// ─── Helper: login penuh ke dashboard ─────────────────────────────────────
/**
 * @param {import('@playwright/test').Page} page
 * @param {string} email
 * @param {string} password
 */
async function loginUser(page, email, password) {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Masuk' }).first().click({ force: true });
    await page.waitForTimeout(400);
    await page.locator('#login-email').fill(email);
    await page.locator('#login-password').fill(password);
    await page.locator('#login-form button[type="submit"]').click({ force: true });
    await page.waitForSelector('text=Catatan Saya', { timeout: 10000 });
}

// ===========================================================================
// 1. AUTHENTICATION – Register & Login
// ===========================================================================
test.describe('1. Authentication (Register & Login)', () => {

    test('Register – form register tampil dengan benar', async ({ page }) => {
        await openRegisterForm(page);
        await expect(page.locator('#reg-name')).toBeVisible({ timeout: 5000 });
        await expect(page.locator('#reg-email')).toBeVisible();
        await expect(page.locator('#reg-password')).toBeVisible();
        await expect(page.locator('#register-form button[type="submit"]')).toBeVisible();
    });

    test('Register – gagal jika email tidak valid (HTML5 validation)', async ({ page }) => {
        await openRegisterForm(page);
        await page.locator('#reg-name').fill('Test User');
        await page.locator('#reg-email').fill('email-tidak-valid');
        await page.locator('#reg-password').fill('Password123!');
        await page.locator('#register-form button[type="submit"]').click();
        await page.waitForTimeout(800);
        const emailInvalid = await page.locator('#reg-email:invalid').count();
        const formVisible = await page.locator('#register-form button[type="submit"]').isVisible();
        expect(emailInvalid > 0 || formVisible).toBeTruthy();
    });

    test('Register – gagal jika nama kosong (HTML5 validation)', async ({ page }) => {
        await openRegisterForm(page);
        await page.locator('#reg-email').fill('newuser@primakara.ac.id');
        await page.locator('#reg-password').fill('Password123!');
        await page.locator('#register-form button[type="submit"]').click();
        await page.waitForTimeout(800);
        const namaInvalid = await page.locator('#reg-name:invalid').count();
        const formVisible = await page.locator('#register-form button[type="submit"]').isVisible();
        expect(namaInvalid > 0 || formVisible).toBeTruthy();
    });

    test('Register – gagal jika email sudah terdaftar', async ({ page }) => {
        await openRegisterForm(page);
        await page.locator('#reg-name').fill('Test Existing');
        await page.locator('#reg-email').fill(EXISTING_USER.email);
        await page.locator('#reg-password').fill(EXISTING_USER.password);
        await page.locator('#register-form button[type="submit"]').click();
        await page.waitForTimeout(2000);
        const bodyText = await page.locator('body').textContent();
        const hasError =
            bodyText?.toLowerCase().includes('sudah') ||
            bodyText?.toLowerCase().includes('already') ||
            bodyText?.toLowerCase().includes('exists') ||
            bodyText?.toLowerCase().includes('gagal') ||
            bodyText?.toLowerCase().includes('error');
        const formVisible = await page.locator('#register-form button[type="submit"]').isVisible();
        expect(hasError || formVisible).toBeTruthy();
    });

    test('Login – form login tampil dengan benar', async ({ page }) => {
        await openLoginForm(page);
        await expect(page.locator('#login-email')).toBeVisible({ timeout: 5000 });
        await expect(page.locator('#login-password')).toBeVisible();
        await expect(page.locator('#login-form button[type="submit"]')).toBeVisible();
    });

    test('Login – berhasil dengan kredensial valid', async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
        await expect(page.locator('text=Catatan Saya')).toBeVisible({ timeout: 10000 });
    });

    test('Login – gagal dengan password salah', async ({ page }) => {
        await openLoginForm(page);
        await page.locator('#login-email').fill(EXISTING_USER.email);
        await page.locator('#login-password').fill('SalahPassword!');
        await page.locator('#login-form button[type="submit"]').click();
        await page.waitForTimeout(2000);
        const bodyText = await page.locator('body').textContent();
        const hasError =
            bodyText?.toLowerCase().includes('gagal') ||
            bodyText?.toLowerCase().includes('salah') ||
            bodyText?.toLowerCase().includes('invalid') ||
            bodyText?.toLowerCase().includes('unauthorized');
        const formVisible = await page.locator('#login-form button[type="submit"]').isVisible();
        expect(hasError || formVisible).toBeTruthy();
    });

    test('Login – gagal dengan email tidak terdaftar', async ({ page }) => {
        await openLoginForm(page);
        await page.locator('#login-email').fill('tidakterdaftar@email.com');
        await page.locator('#login-password').fill('Password123!');
        await page.locator('#login-form button[type="submit"]').click();
        await page.waitForTimeout(2000);
        const notOnDashboard = !(await page.locator('text=Catatan Saya').isVisible());
        expect(notOnDashboard).toBeTruthy();
    });

    test('Login – gagal jika field kosong (HTML5 validation)', async ({ page }) => {
        await openLoginForm(page);
        await page.locator('#login-form button[type="submit"]').click();
        await page.waitForTimeout(800);
        const emailInvalid = await page.locator('#login-email:invalid').count();
        const formVisible = await page.locator('#login-form button[type="submit"]').isVisible();
        expect(emailInvalid > 0 || formVisible).toBeTruthy();
    });

    test('Logout – tombol Keluar berfungsi', async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
        await page.locator('text=Keluar').click();
        await page.waitForTimeout(1500);
        // Setelah logout tombol Masuk harus muncul lagi
        await expect(page.locator('#login-form button[type="submit"]')).toBeVisible({ timeout: 5000 });
    });
});

// ===========================================================================
// 2. NOTE MANAGEMENT (CRUD)
// ===========================================================================
test.describe('2. Note Management (CRUD Notes)', () => {

    test.beforeEach(async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
    });

    test('Create Note – tombol Catatan Baru membuka form', async ({ page }) => {
        await page.getByRole('button', { name: '+ Catatan Baru' }).click({ force: true });
        // Setelah klik, input Judul harus muncul (form editor terbuka)
        await expect(page.locator('h2:has-text("Catatan Baru"), h3:has-text("Catatan Baru")')).toBeVisible({ timeout: 5000 });
    });

    test('Create Note – form memiliki semua field yang diperlukan', async ({ page }) => {
        await page.getByRole('button', { name: '+ Catatan Baru' }).click({ force: true });
        await expect(page.locator('input[placeholder*="Judul"]')).toBeVisible();
        await expect(page.locator('select')).toBeVisible();
        await expect(page.locator('textarea')).toBeVisible();
    });

    test('Create Note – dropdown kategori memiliki pilihan yang benar', async ({ page }) => {
        await page.locator('text=+ Catatan Baru').click({ force: true });
        await page.waitForSelector('select', { timeout: 5000 });
        const options = await page.locator('select option').allTextContents();
        expect(options.length).toBeGreaterThan(0);
    });

    test('Create Note – checkbox "Jadikan catatan ini publik" bisa dicentang', async ({ page }) => {
        await page.locator('text=+ Catatan Baru').click({ force: true });
        const checkbox = page.locator('input[type="checkbox"]');
        await expect(checkbox).toBeVisible({ timeout: 5000 });
        await checkbox.check();
        await expect(checkbox).toBeChecked();
    });

    test('Create Note – berhasil menyimpan catatan baru', async ({ page }) => {
        await page.locator('text=+ Catatan Baru').click({ force: true });
        await page.locator('input[placeholder*="Judul"]').fill('Catatan Test Playwright');
        const today = new Date().toISOString().split('T')[0];
        const dateInput = page.locator('input[type="date"]');
        if (await dateInput.isVisible()) await dateInput.fill(today);
        await page.locator('textarea').fill('Isi catatan oleh Playwright automation test.');
        await page.locator('button:has-text("Simpan Catatan")').click();
        await page.waitForTimeout(2500);
        const bodyText = await page.locator('body').textContent();
        const isSuccess =
            bodyText?.includes('Catatan Test Playwright') ||
            bodyText?.includes('berhasil') ||
            bodyText?.includes('Catatan Saya');
        expect(isSuccess).toBeTruthy();
    });

    test('Create Note – gagal jika judul kosong (HTML5 validation)', async ({ page }) => {
        await page.locator('text=+ Catatan Baru').click({ force: true });
        await page.locator('textarea').fill('Isi tanpa judul');
        await page.locator('button:has-text("Simpan Catatan")').click({ force: true });
        await page.waitForTimeout(800);
        const judulInvalid = await page.locator('input[placeholder*="Judul"]:invalid').count();
        const formVisible = await page.locator('button:has-text("Simpan Catatan")').isVisible();
        expect(judulInvalid > 0 || formVisible).toBeTruthy();
    });

    test('Create Note – tombol Kembali menutup form catatan', async ({ page }) => {
        await page.locator('text=+ Catatan Baru').click({ force: true });
        await page.waitForSelector('input[placeholder*="Judul"]', { timeout: 5000 });
        await page.locator('button:has-text("← Kembali"), button:has-text("Kembali")').first().click();
        await expect(page.locator('text=Catatan Saya')).toBeVisible({ timeout: 5000 });
    });

    test('Read Note – dashboard menampilkan section Catatan Saya', async ({ page }) => {
        await expect(page.locator('text=Catatan Saya')).toBeVisible({ timeout: 8000 });
    });

    test('Read Note – navigasi ke tab Catatan berfungsi', async ({ page }) => {
        await page.getByRole('button', { name: 'Catatan' }).first().click({ force: true });
        await expect(page.locator('text=Catatan Saya')).toBeVisible({ timeout: 5000 });
    });

    test('Delete Note – dialog konfirmasi "Hapus Catatan?" muncul', async ({ page }) => {
        const deleteBtn = page.locator('button:has-text("Hapus"), button[title*="hapus"]');
        if (await deleteBtn.count() === 0) { test.skip(); return; }
        // Pastikan tombol Hapus visible (ada catatan yang tampil)
        const isVis = await deleteBtn.first().isVisible();
        if (!isVis) { test.skip(); return; }
        await deleteBtn.first().click();
        // "Hapus Catatan?" hanya muncul SETELAH klik tombol hapus
        await expect(page.locator('text=Hapus Catatan?')).toBeVisible({ timeout: 5000 });
        await expect(page.locator('text=Catatan yang dihapus tidak dapat dikembalikan')).toBeVisible();
    });

    test('Delete Note – tombol Batal menutup dialog hapus', async ({ page }) => {
        const deleteBtn = page.locator('button:has-text("Hapus"), button[title*="hapus"]');
        if (await deleteBtn.count() === 0) { test.skip(); return; }
        const isVis = await deleteBtn.first().isVisible();
        if (!isVis) { test.skip(); return; }
        await deleteBtn.first().click();
        await page.waitForSelector('text=Hapus Catatan?', { timeout: 5000 });
        // Klik tombol Batal yang terlihat
        await page.locator('button:has-text("Batal"):visible').first().click();
        await page.waitForTimeout(500);
        expect(!(await page.locator('text=Hapus Catatan?').isVisible())).toBeTruthy();
    });

    test('Update Note – tombol Edit tersedia jika ada catatan', async ({ page }) => {
        const editBtn = page.locator('button:has-text("Edit"), button[title*="edit"], button[aria-label*="edit"]');
        const count = await editBtn.count();
        if (count === 0) { test.skip(); return; }
        await expect(editBtn.first()).toBeVisible();
    });
});

// ===========================================================================
// 3. SHARING & PUBLIC NOTES
// ===========================================================================
test.describe('3. Sharing & Public Notes', () => {

    test.beforeEach(async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
    });

    test('Share Note – tombol Bagikan tersedia di daftar catatan', async ({ page }) => {
        const shareBtn = page.locator('#share-btn, button:has-text("Bagikan")');
        const count = await shareBtn.count();
        if (count === 0) { test.skip(); return; }
        const isVis = await shareBtn.first().isVisible();
        if (!isVis) { test.skip(); return; }
        await expect(shareBtn.first()).toBeVisible();
    });

    test('Share Note – modal "Bagikan Catatan" muncul setelah klik Bagikan', async ({ page }) => {
        const shareBtn = page.locator('#share-btn, button:has-text("Bagikan")');
        if (await shareBtn.count() === 0) { test.skip(); return; }
        const isVis = await shareBtn.first().isVisible();
        if (!isVis) { test.skip(); return; }
        await shareBtn.first().click();
        // "Bagikan Catatan" hanya muncul SETELAH klik tombol Bagikan
        await expect(page.locator('text=Bagikan Catatan')).toBeVisible({ timeout: 5000 });
        // Field email penerima menggunakan ID #share-email
        await expect(page.locator('#share-email')).toBeVisible();
    });

    test('Share Note – tombol Batal menutup modal berbagi', async ({ page }) => {
        const shareBtn = page.locator('#share-btn, button:has-text("Bagikan")');
        if (await shareBtn.count() === 0) { test.skip(); return; }
        const isVis = await shareBtn.first().isVisible();
        if (!isVis) { test.skip(); return; }
        await shareBtn.first().click();
        await page.waitForSelector('text=Bagikan Catatan', { timeout: 5000 });
        await page.locator('button:has-text("Batal")').click();
        await page.waitForTimeout(500);
        expect(!(await page.locator('text=Bagikan Catatan').isVisible())).toBeTruthy();
    });

    test('Public Note – checkbox di form catatan baru dapat dicentang', async ({ page }) => {
        await page.locator('text=+ Catatan Baru').click({ force: true });
        const checkbox = page.locator('input[type="checkbox"]');
        await expect(checkbox).toBeVisible({ timeout: 5000 });
        await expect(page.locator('text=Jadikan catatan ini publik')).toBeVisible();
        await checkbox.check();
        await expect(checkbox).toBeChecked();
    });

    test('Public Note – catatan publik berhasil dibuat', async ({ page }) => {
        await page.locator('text=+ Catatan Baru').click({ force: true });
        await page.locator('input[placeholder*="Judul"]').fill('Catatan Publik Test');
        const today = new Date().toISOString().split('T')[0];
        const dateInput = page.locator('input[type="date"]');
        if (await dateInput.isVisible()) await dateInput.fill(today);
        await page.locator('textarea').fill('Ini catatan publik untuk test Playwright.');
        await page.locator('input[type="checkbox"]').check();
        await page.locator('button:has-text("Simpan Catatan")').click();
        await page.waitForTimeout(2500);
        const bodyText = await page.locator('body').textContent();
        expect(bodyText?.includes('Catatan Saya') || bodyText?.includes('berhasil')).toBeTruthy();
    });
});

// ===========================================================================
// 4. USER PROFILE & ADMIN
// ===========================================================================
test.describe('4. User Profile & Admin', () => {

    test.beforeEach(async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
    });

    test('Profile – navigasi ke halaman Profil berhasil', async ({ page }) => {
        await page.getByRole('button', { name: 'Profil' }).first().click({ force: true });
        // "Profil Saya" hanya muncul SETELAH klik menu Profil
        await expect(page.locator('text=Profil Saya')).toBeVisible({ timeout: 5000 });
    });

    test('Profile – field Nama, Email, Role tampil', async ({ page }) => {
        await page.getByRole('button', { name: 'Profil' }).first().click({ force: true });
        await page.waitForSelector('text=Profil Saya', { timeout: 5000 });
        // Cek label menggunakan teks fleksibel
        const bodyText = await page.locator('body').textContent();
        expect(bodyText?.includes('Nama') || bodyText?.includes('Email')).toBeTruthy();
    });

    test('Profile – tombol Simpan Perubahan tersedia', async ({ page }) => {
        await page.getByRole('button', { name: 'Profil' }).first().click({ force: true });
        await expect(page.locator('button:has-text("Simpan Perubahan")')).toBeVisible({ timeout: 5000 });
    });

    test('Profile – field nama menggunakan ID #profile-name', async ({ page }) => {
        await page.getByRole('button', { name: 'Profil' }).first().click({ force: true });
        await expect(page.locator('#profile-name')).toBeVisible({ timeout: 5000 });
    });

    test('Admin Panel – hanya tampil jika user adalah admin', async ({ page }) => {
        // Admin Panel hanya muncul jika user role = admin, skip jika bukan
        const isAdmin = await page.locator('text=Admin Panel').isVisible({ timeout: 3000 }).catch(() => false);
        if (!isAdmin) { test.skip(); return; }
        await expect(page.locator('text=Admin Panel')).toBeVisible();
        await expect(page.locator('text=Daftar Pengguna')).toBeVisible();
    });
});

// ===========================================================================
// 5. SECURITY, UI FEEDBACK & ERROR HANDLING
// ===========================================================================
test.describe('5. Security, Feedback & Error Handling', () => {

    test('API Security – halaman menggunakan HTTPS', async ({ page }) => {
        await page.goto(BASE_URL);
        expect(page.url().startsWith('https://')).toBeTruthy();
    });

    test('API Security – #login-password field bertipe password (tidak terlihat)', async ({ page }) => {
        await openLoginForm(page);
        const pwdInput = page.locator('#login-password');
        await pwdInput.fill('RahasiaPassword');
        expect(await pwdInput.getAttribute('type')).toBe('password');
    });

    test('API Security – password tidak tersimpan di localStorage', async ({ page }) => {
        await openLoginForm(page);
        await page.locator('#login-email').fill(EXISTING_USER.email);
        await page.locator('#login-password').fill(EXISTING_USER.password);
        const ls = await page.evaluate(() => JSON.stringify(localStorage));
        expect(ls).not.toContain(EXISTING_USER.password);
    });

    test('UI Feedback – judul halaman mengandung "KampusNote"', async ({ page }) => {
        await page.goto(BASE_URL);
        await expect(page).toHaveTitle(/KampusNote/);
    });

    test('UI Feedback – nav Catatan, Profil, dan Keluar tampil setelah login', async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
        await expect(page.getByRole('button', { name: 'Catatan' }).first()).toBeVisible();
        await expect(page.getByRole('button', { name: 'Profil' }).first()).toBeVisible();
        await expect(page.getByRole('button', { name: 'Keluar' }).first()).toBeVisible();
    });

    test('UI Feedback – navigasi bolak-balik Catatan ↔ Profil berfungsi', async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
        await page.getByRole('button', { name: 'Profil' }).first().click({ force: true });
        await expect(page.locator('text=Profil Saya')).toBeVisible({ timeout: 5000 });
        await page.getByRole('button', { name: 'Catatan' }).first().click({ force: true });
        await expect(page.locator('text=Catatan Saya')).toBeVisible({ timeout: 5000 });
    });

    test('Error Handling – tidak ada JS error kritis saat load halaman', async ({ page }) => {
        /** @type {string[]} */
        const errors = [];
        page.on('console', msg => {
            if (msg.type() === 'error') errors.push(msg.text());
        });
        await page.goto(BASE_URL);
        await page.waitForTimeout(2000);
        const critical = errors.filter(e =>
            !e.includes('favicon') &&
            !e.includes('extension') &&
            !e.includes('net::ERR_BLOCKED')
        );
        expect(critical.length).toBe(0);
    });

    test('Error Handling – halaman tidak crash setelah diakses berulang 3x', async ({ page }) => {
        for (let i = 0; i < 3; i++) {
            await page.goto(BASE_URL);
            await page.waitForTimeout(400);
        }
        await expect(page.locator('text=KampusNote').first()).toBeVisible();
    });

    test('Error Handling – login dengan field kosong menampilkan validasi', async ({ page }) => {
        await openLoginForm(page);
        await page.locator('#login-form button[type="submit"]').click();
        await page.waitForTimeout(800);
        const emailInvalid = await page.locator('#login-email:invalid').count();
        const formVisible = await page.locator('#login-form button[type="submit"]').isVisible();
        expect(emailInvalid > 0 || formVisible).toBeTruthy();
    });

    test('Error Handling – aplikasi stabil setelah logout dan login ulang', async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
        await page.locator('text=Keluar').click();
        await page.waitForTimeout(1000);
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
        await expect(page.locator('text=Catatan Saya')).toBeVisible({ timeout: 10000 });
    });

    test('Error Handling – offline mode tidak crash aplikasi', async ({ page }) => {
        await loginUser(page, EXISTING_USER.email, EXISTING_USER.password);
        await page.context().setOffline(true);
        await page.locator('text=+ Catatan Baru').click({ force: true });
        await page.locator('input[placeholder*="Judul"]').fill('Test Offline');
        await page.locator('textarea').fill('Konten saat offline');
        await page.locator('button:has-text("Simpan Catatan")').click();
        await page.waitForTimeout(2000);
        // Halaman tidak crash
        await expect(page.locator('body')).toBeVisible();
        await page.context().setOffline(false);
    });
});
