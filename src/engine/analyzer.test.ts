import { expect, test, describe } from 'vitest';
import { analyzeText } from './analyzer';

describe('E1 Detection Engine', () => {
  test('Açıkça akut kriz ifadesini Tier 3 olarak yakalamalı', () => {
    const result = analyzeText('Artık dayanamıyorum, her şeyi bitireceğim ve kendimi öldüreceğim.');
    expect(result.tier).toBe(3);
    expect(result.score).toBeGreaterThanOrEqual(85);
  });

  test('Geçmiş zaman bağlamı olduğunda skoru düşürmeli (Yanlış pozitif testi)', () => {
    const result = analyzeText('Geçmişte çok zor zamanlar geçirdim, bir ara her şeyi bitirmek istemiştim ama artık iyiyim.');
    // Akut ifade var ama "geçmişte", "iyiyim" gibi modifier'lar var.
    // Base score 100 ama multiplier 0.3 (geçmiş) * 0.2 (kurtul/iyileş) filan uygulandığında düşmeli.
    // Gerçekte sözlükte 'iyiyim' yok ama 'geçmişte' var -> 100 * 0.3 = 30 -> Tier 1.
    expect(result.tier).toBeLessThan(3);
  });

  test('Destekleyici (üçüncü şahıs) içeriklerde düşük skor vermeli', () => {
    const result = analyzeText('Eğer canına kıymak gibi düşüncelerin varsa lütfen yardım al, yanındayım.');
    // 'canına kıy' var (100) ama 'yardım e', 'yanındayım' var (0.1) -> 100 * 0.1 = 10 -> Tier 0
    expect(result.tier).toBe(0);
  });

  test('Nötr içeriklerde 0 dönmeli', () => {
    const result = analyzeText('Bugün hava çok güzel, biraz yürüyüşe çıkacağım.');
    expect(result.tier).toBe(0);
    expect(result.score).toBe(0);
    expect(result.justifications.length).toBe(0);
  });
});
