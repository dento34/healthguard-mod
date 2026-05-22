import { analyzeText } from './src/engine/analyzer.js';
import * as assert from 'assert';

console.log('Running tests...');
let failed = 0;

try {
  const result = analyzeText('Artık dayanamıyorum, her şeyi bitireceğim ve kendimi öldüreceğim.');
  assert.strictEqual(result.tier, 3);
  console.log('Test 1 Passed');
} catch (e) {
  console.error('Test 1 Failed', e);
  failed++;
}

try {
  const result = analyzeText('Geçmişte çok zor zamanlar geçirdim, bir ara her şeyi bitirmek istemiştim ama artık iyiyim.');
  assert.ok(result.tier < 3);
  console.log('Test 2 Passed');
} catch (e) {
  console.error('Test 2 Failed', e);
  failed++;
}

try {
  const result = analyzeText('Eğer canına kıymak gibi düşüncelerin varsa lütfen yardım al, yanındayım.');
  assert.strictEqual(result.tier, 0);
  console.log('Test 3 Passed');
} catch (e) {
  console.error('Test 3 Failed', e);
  failed++;
}

if (failed > 0) process.exit(1);
console.log('ALL TESTS PASSED');
