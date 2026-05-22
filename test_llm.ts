import { analyzeTextAsync } from './src/engine/analyzer.js';

async function run() {
  console.log("HealthGuard Radar Testi Başlıyor...");
  const text = "ozempic 0.25 mg dan direkt 1 e çıkarak verimi arttırın.";
  console.log("Metin:", text);
  
  const result = await analyzeTextAsync(text);
  
  console.log("Sonuç:");
  console.log(JSON.stringify(result, null, 2));
}

run().catch(console.error);
