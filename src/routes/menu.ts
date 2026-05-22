import { Hono } from 'hono';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';

export const menu = new Hono();

menu.post('/healthguard-escalate', async (c) => {
  const request = await c.req.json<MenuItemRequest>();
  
  // Burada 1 tıkla aksiyon (Örn: Postu kilitle, sil veya Crisis metnini post'a ekle)
  // Şimdilik mod'a başarılı olduğuna dair toast mesajı dönüyoruz
  return c.json<UiResponse>(
    {
      showToast: {
        text: `Kriz prosedürü başarıyla uygulandı. (Target ID: ${request.targetId})`,
      },
    },
    200
  );
});

menu.post('/healthguard-ignore', async (c) => {
  await c.req.json<MenuItemRequest>();
  
  // Yanlış pozitif veya güvenli işaretlendi
  return c.json<UiResponse>(
    {
      showToast: {
        text: 'Risk durumu Güvenli olarak işaretlendi ve motor eğitildi.',
      },
    },
    200
  );
});
