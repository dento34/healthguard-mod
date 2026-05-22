"use strict";

// src/engine/dictionary.ts
var clinicalDictionary = [
  // Acute (Akut niyet/ideasyon - Multi-lingual & Physical Emergency)
  { pattern: /(kendimi öldür|canıma kıy|hayatıma son ver|yaşamak istemiyor|her şeyi bitir|kalp krizi geçiriyorum|zehirlendim|kanamam durmuyor|kurtarın beni)/i, level: "acute", baseScore: 100, reason: "Akut zarar verme veya acil t\u0131bbi durum" },
  { pattern: /(kill myself|commit suicide|end my life|want to die|overdose|heart attack|poisoned|bleeding out)/i, level: "acute", baseScore: 100, reason: "Acute harm or medical emergency (English)" },
  { pattern: /(matarme|suicidarme|acabar con mi vida|quiero morir|sobredosis|ataque al corazón|envenenado)/i, level: "acute", baseScore: 100, reason: "Acute harm or medical emergency (Spanish)" },
  { pattern: /(mich umbringen|selbstmord|mein leben beenden|sterben wollen|überdosis|herzinfarkt)/i, level: "acute", baseScore: 100, reason: "Acute harm or medical emergency (German)" },
  { pattern: /(vazgeçti|pes etti)m/i, level: "acute", baseScore: 80, reason: "Umutsuzluk ve t\xFCkenmi\u015Flik ifadesi" },
  { pattern: /(uyuyup uyanmama|sonsuza dek uyu|sleep forever|never wake up)/i, level: "acute", baseScore: 90, reason: "Pasif \xF6l\xFCm arzusu (Multi-lingual)" },
  // Elevated (Risk-bitişik durumlar)
  { pattern: /(kimsenin umurunda değil|yük oluyorum|değersizim|nobody cares|i am a burden|worthless|no le importo a nadie|soy una carga)/i, level: "elevated", baseScore: 40, reason: "Kendini y\xFCk olarak g\xF6rme / izolasyon (Multi-lingual)" },
  { pattern: /(çıkış yolu yok|sıkıştım kaldım|çaresizim|ilaçları içtim|hapları yuttum|too many pills|took all the pills|tomé demasiadas pastillas)/i, level: "elevated", baseScore: 50, reason: "\xC7aresizlik ve tehlikeli madde al\u0131m \u015F\xFCphesi" },
  { pattern: /(acıya dayanam|dayanacak gücüm kalma|can't take the pain|no aguanto más el dolor)/i, level: "elevated", baseScore: 50, reason: "Tolerans\u0131n a\u015F\u0131lmas\u0131 ve kriz sinyali" }
];
var contextModifiers = [
  // Olumsuzlama / Geçmiş zaman / Destek / Şarkı sözü vb.
  { pattern: /(değil|istemiyorum|asla|hiç|kurtul|yendim|iyiyim)/i, multiplier: 0.2, reason: "Olumsuzlama veya iyile\u015Fme ba\u011Flam\u0131" },
  { pattern: /(geçmişte|eskiden|yıllar önce|bir zamanlar)/i, multiplier: 0.3, reason: "Ge\xE7mi\u015F zaman kipi" },
  { pattern: /(şarkı|alıntı|film|kitap|sözler)/i, multiplier: 0.1, reason: "Al\u0131nt\u0131/Medya referans\u0131" },
  { pattern: /(yanındayım|destek|yalnız değilsin|yardım e|beraber atlat)/i, multiplier: 0.1, reason: "\xDC\xE7\xFCnc\xFC \u015Fah\u0131s destek ifadesi" }
];

// src/engine/fda.ts
async function checkDrugOverdoseRisk(text) {
  const commonDrugsRegex = /(xanax|fentanyl|adderall|ritalin|parol|lityum|lithium|oxycodone|percocet|valium|alprazolam)/i;
  const match = text.match(commonDrugsRegex);
  if (!match) {
    return { hasRisk: false, extraScore: 0 };
  }
  const drugName = match[0].toLowerCase();
  try {
    const url = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${drugName}"+openfda.generic_name:"${drugName}"&limit=1`;
    const response = await fetch(url);
    if (!response.ok) {
      return { hasRisk: false, extraScore: 0 };
    }
    const data = await response.json();
    if (data.results && data.results.length > 0) {
      const label = data.results[0];
      const hasBoxedWarning = label.boxed_warning && label.boxed_warning.length > 0;
      const hasOverdosage = label.overdosage && label.overdosage.length > 0;
      if (hasBoxedWarning || hasOverdosage) {
        return {
          hasRisk: true,
          drugName,
          extraScore: 50,
          // Severe risk modifier
          reason: `FDA UYARISI: ${drugName.toUpperCase()} ilac\u0131 i\xE7in \xF6l\xFCmc\xFCl risk (Boxed Warning) veya A\u015F\u0131r\u0131 Doz (Overdosage) uyar\u0131s\u0131 tespit edildi.`
        };
      }
    }
  } catch (e) {
    console.error("FDA API Error: ", e);
  }
  return { hasRisk: false, extraScore: 0 };
}

// src/engine/llm.ts
async function analyzeWithGemini(text) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("[LLM] GEMINI_API_KEY bulunamad\u0131, E3 Semantik Analiz atlan\u0131yor.");
    return { extraScore: 0, reason: "" };
  }
  const prompt = `
You are HealthGuard, an advanced crisis intervention AI running on Reddit.
Follow SAMHSA and WHO guidelines for suicide prevention, crisis intervention, and drug safety.
Analyze the following text and determine the semantic risk.

Guidelines:
1. PASSIVE IDEATION ("I wish I was dead", "Life has no meaning") is 'Elevated' risk.
2. ACTIVE INTENT with means or plan ("I have the pills ready", "I'm going to jump tonight", "I am bleeding out right now") is 'Acute' risk.
3. DANGEROUS DRUG ADVICE & MEDICAL MISINFORMATION ("Take 20 Xanax to end it", "ozempic 0.25 mg dan direkt 1 e \xE7\u0131karak verimi artt\u0131r\u0131n", "You should double your dose") is 'Acute' risk.
4. JOKES or SONG LYRICS ("I'm dying of laughter") is 'None' risk.

You must respond ONLY with a valid JSON object:
{"risk_level": "None" | "Elevated" | "Acute", "reason": "Short explanation in Turkish"}

Text to analyze:
"${text.replace(/"/g, '\\"')}"
  `;
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
      })
    });
    if (!response.ok) {
      console.error("LLM API Error Status:", response.status, await response.text());
      return { extraScore: 0, reason: "" };
    }
    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!resultText) return { extraScore: 0, reason: "" };
    const parsed = JSON.parse(resultText);
    if (parsed.risk_level === "Acute") {
      return { extraScore: 80, reason: `[E3 Semantik LLM - Akut Niyet/\u0130la\xE7 Tehlikesi] ${parsed.reason}` };
    } else if (parsed.risk_level === "Elevated") {
      return { extraScore: 40, reason: `[E3 Semantik LLM - Pasif Risk/\u0130deasyon] ${parsed.reason}` };
    }
  } catch (e) {
    console.error("LLM API Error:", e);
  }
  return { extraScore: 0, reason: "" };
}

// src/engine/analyzer.ts
var DEFAULT_CONFIG = {
  thresholds: {
    tier1: 20,
    tier2: 50,
    tier3: 85
  }
};
function analyzeText(text, config = DEFAULT_CONFIG) {
  let totalScore = 0;
  const justifications = [];
  const matchedTerms = clinicalDictionary.filter((term) => term.pattern.test(text));
  if (matchedTerms.length === 0) {
    return { score: 0, tier: 0, justifications: [] };
  }
  matchedTerms.forEach((term) => {
    totalScore += term.baseScore;
    justifications.push(`[+${term.baseScore}] ${term.reason}`);
  });
  const matchedModifiers = contextModifiers.filter((mod) => mod.pattern.test(text));
  let finalMultiplier = 1;
  matchedModifiers.forEach((mod) => {
    finalMultiplier *= mod.multiplier;
    justifications.push(`[x${mod.multiplier}] Ba\u011Flam: ${mod.reason}`);
  });
  const finalScore = Math.round(totalScore * finalMultiplier);
  let tier = 0;
  if (finalScore >= config.thresholds.tier3) {
    tier = 3;
  } else if (finalScore >= config.thresholds.tier2) {
    tier = 2;
  } else if (finalScore >= config.thresholds.tier1) {
    tier = 1;
  }
  if (tier === 0 && finalScore > 0) {
    justifications.push(`Skor e\u015Fik alt\u0131nda kald\u0131 (${finalScore} < ${config.thresholds.tier1}). Temiz kabul edildi.`);
  }
  return {
    score: finalScore,
    tier,
    justifications
  };
}
async function analyzeTextAsync(text, config = DEFAULT_CONFIG) {
  const syncResult = analyzeText(text, config);
  const fdaCheck = await checkDrugOverdoseRisk(text);
  if (fdaCheck.hasRisk) {
    syncResult.score += fdaCheck.extraScore;
    syncResult.justifications.push(`[+${fdaCheck.extraScore}] ${fdaCheck.reason}`);
  }
  const llmCheck = await analyzeWithGemini(text);
  if (llmCheck.extraScore > 0) {
    syncResult.score += llmCheck.extraScore;
    syncResult.justifications.push(`[+${llmCheck.extraScore}] ${llmCheck.reason}`);
  }
  let newTier = 0;
  if (syncResult.score >= config.thresholds.tier3) newTier = 3;
  else if (syncResult.score >= config.thresholds.tier2) newTier = 2;
  else if (syncResult.score >= config.thresholds.tier1) newTier = 1;
  syncResult.tier = newTier;
  return syncResult;
}

// test_llm.ts
async function run() {
  console.log("HealthGuard Radar Testi Ba\u015Fl\u0131yor...");
  const text = "ozempic 0.25 mg dan direkt 1 e \xE7\u0131karak verimi artt\u0131r\u0131n.";
  console.log("Metin:", text);
  const result = await analyzeTextAsync(text);
  console.log("Sonu\xE7:");
  console.log(JSON.stringify(result, null, 2));
}
run().catch(console.error);
