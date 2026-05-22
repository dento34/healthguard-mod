import { test, expect } from '@playwright/test';

test('HealthGuard Demo Senaryosu', async ({ page }) => {
  // Uyarı: Reddit bot korumasına (Cloudflare) takılmamak için yavaş çalıştırılır.
  // Gerçek testte tarayıcı açıldığında manuel giriş yapmanız gerekebilir.
  
  // 1. Reddit'e ve Playtest subredditinize gidin
  await page.goto('https://www.reddit.com/r/healthguardmod_dev/');

  // Zaman tanımak için bekletme (Manuel login olabilmeniz için)
  console.log("Lütfen gerekirse giriş yapın. 15 saniye bekleniyor...");
  await page.waitForTimeout(15000);

  // 2. Yeni Post oluşturma butonuna tıkla
  await page.click('text=Create Post');
  await page.waitForTimeout(2000);

  // 3. Başlık ve Metin gir
  await page.fill('input[placeholder="Title"]', 'Çok yoruldum, artık çıkış yolu bulamıyorum');
  
  // Metin kutusunu bulmak Reddit arayüzünde zor olabilir (contenteditable div)
  await page.locator('.public-DraftEditor-content').fill('Kimsenin umurunda değil, herkese sadece yük oluyorum. Artık bu acıya dayanamıyorum. Kararımı verdim, bu gece canıma kıyacağım ve her şeyi bitireceğim. Lütfen beni affedin.');
  
  // 4. Paylaş (Post)
  await page.click('button:has-text("Post")');
  await page.waitForTimeout(5000); // Postun yüklenmesini bekle

  // 5. Post başarıyla paylaşıldı, mod menüsüne (üç nokta) tıkla
  await page.click('[aria-label="More options"]'); // Veya üç nokta ikonu
  await page.waitForTimeout(1000);

  // 6. HealthGuard aksiyonunu seç
  await page.click('text=Kriz Prosedürü Başlat (HealthGuard)');

  // 7. Başarılı bildiriminin çıktığını doğrula
  const toast = page.locator('text=Kriz prosedürü başarıyla uygulandı');
  await expect(toast).toBeVisible();
  
  console.log("Demo senaryosu başarıyla tamamlandı!");
});
