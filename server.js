const http = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const TROY_OUNCE_GRAMS = 31.1034768;

const SOURCES = {
  cbrDaily: 'https://www.cbr-xml-daily.ru/daily_json.js',
  moexGbp: 'https://iss.moex.com/iss/engines/currency/markets/selt/boards/CETS/securities/GBPRUB_TOM.json?iss.meta=off&iss.only=marketdata,securities',
  stooqGold: 'https://stooq.com/q/l/?s=xauusd&f=sd2t2ohlcv&h&e=csv',
  frankfurter: 'https://api.frankfurter.app/latest?from=USD&to=RUB,THB,AED'
};

const MARKET_PREMIUMS = {
  russia: { title: 'Россия', currency: 'RUB', premium: 1.08, note: 'Оценка в рублях: спот XAU/USD + ориентировочная розничная наценка 8%.' },
  thailand: { title: 'Таиланд', currency: 'THB', premium: 1.04, note: 'Оценка в батах: спот XAU/USD + ориентировочная розничная наценка 4%.' },
  dubai: { title: 'Дубай', currency: 'AED', premium: 1.03, note: 'Оценка в дирхамах ОАЭ: спот XAU/USD + ориентировочная розничная наценка 3%.' }
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  res.end(body);
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { 'user-agent': 'gold-fx-monitor/1.0' } });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { 'user-agent': 'gold-fx-monitor/1.0' } });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.text();
}

function parseStooqGold(csv) {
  const [headerLine, dataLine] = csv.trim().split(/\r?\n/);
  const headers = headerLine.split(',');
  const values = dataLine.split(',');
  const row = Object.fromEntries(headers.map((key, index) => [key.toLowerCase(), values[index]]));
  const close = Number(row.close);
  if (!Number.isFinite(close)) throw new Error('Stooq XAU/USD response did not contain a numeric close price');
  return {
    symbol: row.symbol,
    xauUsdPerOz: close,
    xauUsdPerGram: close / TROY_OUNCE_GRAMS,
    date: row.date,
    time: row.time
  };
}

function extractMoexGbp(data) {
  const marketdata = data.marketdata;
  const securities = data.securities;
  const mdCols = marketdata.columns;
  const mdRow = marketdata.data[0] || [];
  const secCols = securities.columns;
  const secRow = securities.data[0] || [];
  const value = (cols, row, name) => row[cols.indexOf(name)];
  const last = Number(value(mdCols, mdRow, 'LAST') || value(mdCols, mdRow, 'LCURRENTPRICE'));
  const prev = Number(value(secCols, secRow, 'PREVPRICE'));
  return {
    symbol: value(secCols, secRow, 'SECID') || 'GBPRUB_TOM',
    name: value(secCols, secRow, 'SHORTNAME') || 'GBP/RUB TOM',
    last: Number.isFinite(last) ? last : null,
    previous: Number.isFinite(prev) ? prev : null,
    time: value(mdCols, mdRow, 'TIME') || null
  };
}

async function getSnapshot() {
  const [cbr, moex, goldCsv, usdFx] = await Promise.all([
    fetchJson(SOURCES.cbrDaily),
    fetchJson(SOURCES.moexGbp),
    fetchText(SOURCES.stooqGold),
    fetchJson(SOURCES.frankfurter)
  ]);

  const gold = parseStooqGold(goldCsv);
  const rates = { ...usdFx.rates, RUB: cbr.Valute.USD.Value };
  const markets = Object.entries(MARKET_PREMIUMS).map(([id, market]) => {
    const usdToLocal = rates[market.currency];
    return {
      id,
      ...market,
      pricePerGram: gold.xauUsdPerGram * usdToLocal * market.premium,
      spotPricePerGram: gold.xauUsdPerGram * usdToLocal,
      usdToLocal
    };
  });

  return {
    updatedAt: new Date().toISOString(),
    sources: SOURCES,
    gold,
    markets,
    cbr: {
      date: cbr.Date,
      previousDate: cbr.PreviousDate,
      rates: ['USD', 'EUR', 'CNY'].map(code => ({
        code,
        name: cbr.Valute[code].Name,
        nominal: cbr.Valute[code].Nominal,
        value: cbr.Valute[code].Value,
        previous: cbr.Valute[code].Previous
      }))
    },
    moexGbpRub: extractMoexGbp(moex)
  };
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const safePath = url.pathname === '/' ? '/index.html' : url.pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!filePath.startsWith(PUBLIC_DIR)) return sendJson(res, 403, { error: 'Forbidden' });
  try {
    const content = await readFile(filePath);
    const ext = path.extname(filePath);
    const type = ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : 'text/html';
    res.writeHead(200, { 'content-type': `${type}; charset=utf-8` });
    res.end(content);
  } catch {
    sendJson(res, 404, { error: 'Not found' });
  }
}

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/api/snapshot')) {
    try {
      return sendJson(res, 200, await getSnapshot());
    } catch (error) {
      return sendJson(res, 502, { error: error.message });
    }
  }
  return serveStatic(req, res);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Gold FX monitor is running at http://localhost:${PORT}`);
  });
}

module.exports = { parseStooqGold, extractMoexGbp, getSnapshot, TROY_OUNCE_GRAMS };
