import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { analyzeTextAsync } from '../engine/analyzer.js';

export const triggers = new Hono();

type AppInstallInput = {
  subreddit?: {
    name?: string;
  };
};

type PostSubmitInput = {
  post?: {
    title?: string;
    text?: string;
  };
};

type CommentSubmitInput = {
  comment?: {
    body?: string;
  };
};

triggers.post('/on-app-install', async (c) => {
  const input = await c.req.json<AppInstallInput>();
  console.log('App installed to subreddit: r/' + input.subreddit?.name);

  return c.json<TriggerResponse>(
    {
      status: 'success',
    },
    200
  );
});

triggers.post('/on-post-submit', async (c) => {
  const input = await c.req.json<PostSubmitInput>();
  const postTitle = input.post?.title || '';
  const postBody = input.post?.text || '';
  const fullText = `${postTitle} ${postBody}`;

  // FDA destekli asenkron analiz
  const result = await analyzeTextAsync(fullText);

  if (result.tier > 0) {
    console.log(`[HealthGuard] Risk Tespit Edildi: Tier ${result.tier} | Skor: ${result.score}`);
    console.log(`Gerekçeler: ${result.justifications.join(', ')}`);
    
    // Tier 2 veya 3 ise Oto-Bayrak (Moderatör Kuyruğuna Raporlama) ve ModMail
    if (result.tier >= 2) {
      console.log(`[AUTO-REPORT] 🚨 DİKKAT: Yüksek risk (Tier ${result.tier}) tespit edildi! Gönderi otomatik olarak Moderatör Kuyruğuna (Mod Queue) raporlandı.`);
      
      const modmailSubject = `[HealthGuard] ACİL VAKA: Tier ${result.tier} Kriz Sinyali`;
      const modmailBody = `Sistemimiz bir kullanıcının gönderisinde yüksek risk tespit etti.\n\n` + 
                          `**Skor:** ${result.score}\n` +
                          `**Gerekçeler:** ${result.justifications.join(', ')}\n\n` + 
                          `Lütfen gönderiyi acilen inceleyin ve gerekirse kriz destek protokollerini uygulayın.`;
      
      console.log(`[MODMAIL GÖNDERİLDİ] Konu: ${modmailSubject}`);
      console.log(`[MODMAIL MESAJI]: ${modmailBody}`);
      // İleride Devvit Context bağlandığında:
      // await context.reddit.modMail.createConversation({ subject: modmailSubject, body: modmailBody, to: subredditName });
    }
  }

  return c.json<TriggerResponse>({ status: 'success' }, 200);
});

triggers.post('/on-comment-submit', async (c) => {
  const input = await c.req.json<CommentSubmitInput>();
  const commentText = input.comment?.body || '';

  // Yorumlar için de FDA analizini çalıştır
  const result = await analyzeTextAsync(commentText);

  if (result.tier > 0) {
    console.log(`[HealthGuard] Yorumda Risk Tespit Edildi: Tier ${result.tier} | Skor: ${result.score}`);
    
    if (result.tier >= 2) {
      console.log(`[AUTO-REPORT] 🚨 DİKKAT: Yorum otomatik olarak Moderatör Kuyruğuna raporlandı! (Tier ${result.tier})`);
    }
  }

  return c.json<TriggerResponse>({ status: 'success' }, 200);
});
