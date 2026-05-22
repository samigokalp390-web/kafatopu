/**
 * KAFA TOPU 2D - Google OAuth Konfigürasyonu
 * ============================================
 * 
 * Gerçek Google hesaplarıyla giriş yapmak için bu dosyaya
 * kendi Google Client ID'nizi yazmanız gerekmektedir.
 * 
 * NASIL ALINIR? (Ücretsiz, 5 dakika)
 * ====================================
 * 1. https://console.cloud.google.com adresine gidin
 * 2. Yeni proje oluşturun (örn: "Kafa Topu Oyunu")  
 * 3. Sol menüden: APIs & Services > Credentials tıklayın
 * 4. "+ CREATE CREDENTIALS" > "OAuth 2.0 Client ID" seçin
 * 5. Application type: "Web application" seçin
 * 6. Authorized JavaScript origins'e ekleyin: http://localhost:3000
 * 7. "CREATE" tuşuna basın
 * 8. Gelen "Client ID" değerini aşağıya yapıştırın (xxxxx.apps.googleusercontent.com şeklinde)
 * 
 * NOT: Bu dosyayı index.html'de app.js'den ÖNCE yükleyin.
 */

window.KAFATOPU_GOOGLE_CLIENT_ID = '';
// Örnek: window.KAFATOPU_GOOGLE_CLIENT_ID = '123456789-abcdefg.apps.googleusercontent.com';
