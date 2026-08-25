const test = require('node:test');
const assert = require('node:assert/strict');
const { parseStooqGold, extractMoexGbp, TROY_OUNCE_GRAMS } = require('../server');

test('parseStooqGold converts XAU/USD ounce price to gram price', () => {
  const parsed = parseStooqGold('Symbol,Date,Time,Open,High,Low,Close,Volume\nXAUUSD,2026-08-25,12:00:00,2500,2510,2490,2488.278144,0');
  assert.equal(parsed.symbol, 'XAUUSD');
  assert.equal(parsed.xauUsdPerGram, 2488.278144 / TROY_OUNCE_GRAMS);
});

test('extractMoexGbp reads last market price and metadata', () => {
  const parsed = extractMoexGbp({
    marketdata: { columns: ['SECID', 'LAST', 'TIME'], data: [['GBPRUB_TOM', 101.2, '18:40:00']] },
    securities: { columns: ['SECID', 'SHORTNAME', 'PREVPRICE'], data: [['GBPRUB_TOM', 'GBP/RUB TOM', 100.5]] }
  });
  assert.equal(parsed.last, 101.2);
  assert.equal(parsed.previous, 100.5);
  assert.equal(parsed.name, 'GBP/RUB TOM');
});
