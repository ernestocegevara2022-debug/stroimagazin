const money = (value, currency) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
const number = value => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 }).format(value);

const statusNode = document.querySelector('#status');
const goldCards = document.querySelector('#goldCards');
const cbrRates = document.querySelector('#cbrRates');
const gbpRate = document.querySelector('#gbpRate');
const gbpMeta = document.querySelector('#gbpMeta');

function deltaClass(delta) {
  if (delta > 0) return 'delta-up';
  if (delta < 0) return 'delta-down';
  return '';
}

function render(snapshot) {
  statusNode.textContent = `Обновлено: ${new Date(snapshot.updatedAt).toLocaleString('ru-RU')}. Спот XAU/USD: ${number(snapshot.gold.xauUsdPerOz)} $/oz.`;

  goldCards.innerHTML = snapshot.markets.map(market => `
    <article class="card">
      <h3>${market.title}</h3>
      <strong>${money(market.pricePerGram, market.currency)}</strong>
      <p>Спот без наценки: ${money(market.spotPricePerGram, market.currency)} за грамм.</p>
      <p>${market.note}</p>
    </article>
  `).join('');

  cbrRates.innerHTML = snapshot.cbr.rates.map(rate => {
    const delta = rate.value - rate.previous;
    return `<tr><td>${rate.code}<br><small>${rate.name}</small></td><td>${number(rate.value)} ₽ за ${rate.nominal}</td><td class="${deltaClass(delta)}">${delta > 0 ? '+' : ''}${number(delta)}</td></tr>`;
  }).join('');

  if (snapshot.moexGbpRub.last) {
    gbpRate.textContent = `${number(snapshot.moexGbpRub.last)} ₽`;
    gbpMeta.textContent = `${snapshot.moexGbpRub.name}, инструмент ${snapshot.moexGbpRub.symbol}, время MOEX: ${snapshot.moexGbpRub.time || '—'}.`;
  } else {
    gbpRate.textContent = 'Нет сделки';
    gbpMeta.textContent = 'MOEX не вернула последнюю цену; проверьте торговую сессию.';
  }
}

async function loadSnapshot() {
  statusNode.textContent = 'Загрузка данных…';
  const response = await fetch('/api/snapshot');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Ошибка загрузки');
  render(data);
}

document.querySelector('#refresh').addEventListener('click', () => loadSnapshot().catch(error => {
  statusNode.textContent = `Ошибка: ${error.message}`;
}));

loadSnapshot().catch(error => {
  statusNode.textContent = `Ошибка: ${error.message}`;
});
setInterval(loadSnapshot, 60_000);
