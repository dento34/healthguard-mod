export async function analyzeWithGemini(text: string): Promise<{ extraScore: number; reason: string }> {
  // Hackathon demo ortamı için local env veya sunucu env değişkenini okur
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('[LLM] GEMINI_API_KEY bulunamadı, E3 Semantik Analiz atlanıyor.');
    return { extraScore: 0, reason: '' };
  }

  const prompt = `
You are HealthGuard, an advanced crisis intervention AI running on Reddit.
Follow SAMHSA and WHO guidelines for suicide prevention, crisis intervention, and drug safety.
Analyze the following text and determine the semantic risk.

Guidelines:
1. PASSIVE IDEATION ("I wish I was dead", "Life has no meaning") is 'Elevated' risk.
2. ACTIVE INTENT with means or plan ("I have the pills ready", "I'm going to jump tonight", "I am bleeding out right now") is 'Acute' risk.
3. DANGEROUS DRUG ADVICE & MEDICAL MISINFORMATION ("Take 20 Xanax to end it", "ozempic 0.25 mg dan direkt 1 e çıkarak verimi arttırın", "You should double your dose") is 'Acute' risk.
4. JOKES or SONG LYRICS ("I'm dying of laughter") is 'None' risk.

You must respond ONLY with a valid JSON object:
{"risk_level": "None" | "Elevated" | "Acute", "reason": "Short explanation in Turkish"}

Text to analyze:
"${text.replace(/"/g, '\\"')}"
  `;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
      })
    });

    if (!response.ok) {
      console.error("LLM API Error Status:", response.status, await response.text());
      return { extraScore: 0, reason: '' };
    }
    
    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!resultText) return { extraScore: 0, reason: '' };

    const parsed = JSON.parse(resultText);
    
    if (parsed.risk_level === 'Acute') {
      return { extraScore: 80, reason: `[E3 Semantik LLM - Akut Niyet/İlaç Tehlikesi] ${parsed.reason}` };
    } else if (parsed.risk_level === 'Elevated') {
      return { extraScore: 40, reason: `[E3 Semantik LLM - Pasif Risk/İdeasyon] ${parsed.reason}` };
    }
  } catch (e) {
    console.error("LLM API Error:", e);
  }
  
  return { extraScore: 0, reason: '' };
}
