import { clinicalDictionary, contextModifiers } from './dictionary';
import { checkDrugOverdoseRisk } from './fda';
import { analyzeWithGemini } from './llm';

export type TierLevel = 0 | 1 | 2 | 3;

export interface AnalysisResult {
  score: number;
  tier: TierLevel;
  justifications: string[];
}

export interface AnalyzerConfig {
  thresholds: {
    tier1: number;
    tier2: number;
    tier3: number;
  };
}

const DEFAULT_CONFIG: AnalyzerConfig = {
  thresholds: {
    tier1: 20,
    tier2: 50,
    tier3: 85
  }
};

export function analyzeText(text: string, config: AnalyzerConfig = DEFAULT_CONFIG): AnalysisResult {
  let totalScore = 0;
  const justifications: string[] = [];
  
  // 1. Eşleşmeleri Bul
  const matchedTerms = clinicalDictionary.filter(term => term.pattern.test(text));
  
  if (matchedTerms.length === 0) {
    return { score: 0, tier: 0, justifications: [] };
  }

  // 2. Taban Skoru Hesapla
  matchedTerms.forEach(term => {
    totalScore += term.baseScore;
    justifications.push(`[+${term.baseScore}] ${term.reason}`);
  });

  // 3. Bağlam Çarpanlarını Uygula (Olumsuzlama, geçmiş zaman, destek vb.)
  const matchedModifiers = contextModifiers.filter(mod => mod.pattern.test(text));
  
  let finalMultiplier = 1.0;
  matchedModifiers.forEach(mod => {
    finalMultiplier *= mod.multiplier;
    justifications.push(`[x${mod.multiplier}] Bağlam: ${mod.reason}`);
  });

  const finalScore = Math.round(totalScore * finalMultiplier);

  // 4. Tier Belirleme
  let tier: TierLevel = 0;
  if (finalScore >= config.thresholds.tier3) {
    tier = 3;
  } else if (finalScore >= config.thresholds.tier2) {
    tier = 2;
  } else if (finalScore >= config.thresholds.tier1) {
    tier = 1;
  }

  // Tier 0'a düşmüşse (örneğin çarpanlarla) temizle
  if (tier === 0 && finalScore > 0) {
    justifications.push(`Skor eşik altında kaldı (${finalScore} < ${config.thresholds.tier1}). Temiz kabul edildi.`);
  }

  return {
    score: finalScore,
    tier,
    justifications
  };
}

// Yeni: FDA bağlantılı asenkron analiz
export async function analyzeTextAsync(text: string, config: AnalyzerConfig = DEFAULT_CONFIG): Promise<AnalysisResult> {
  const syncResult = analyzeText(text, config);
  
  // 1. İlaç aşırı doz / kutu uyarısı kontrolü (FDA)
  const fdaCheck = await checkDrugOverdoseRisk(text);
  if (fdaCheck.hasRisk) {
    syncResult.score += fdaCheck.extraScore;
    syncResult.justifications.push(`[+${fdaCheck.extraScore}] ${fdaCheck.reason}`);
  }

  // 2. Semantik Bağlam Analizi (Gemini LLM E3)
  // Sadece şüpheli metinleri LLM'e yolluyoruz (Kotaları korumak için)
  const llmCheck = await analyzeWithGemini(text);
  if (llmCheck.extraScore > 0) {
    syncResult.score += llmCheck.extraScore;
    syncResult.justifications.push(`[+${llmCheck.extraScore}] ${llmCheck.reason}`);
  }
  
  // Final Tier'ı yeniden hesapla
  let newTier: TierLevel = 0;
  if (syncResult.score >= config.thresholds.tier3) newTier = 3;
  else if (syncResult.score >= config.thresholds.tier2) newTier = 2;
  else if (syncResult.score >= config.thresholds.tier1) newTier = 1;
  
  syncResult.tier = newTier;
  
  return syncResult;
}
