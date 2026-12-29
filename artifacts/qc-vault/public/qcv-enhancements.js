(() => {
  'use strict';

  const CURRENCIES = ['GBP', 'USD', 'EUR', 'CNY', 'CAD', 'AUD', 'JPY', 'CHF', 'SEK', 'PLN', 'NZD', 'HKD', 'SGD', 'KRW'];
  const currencyNames = {
    GBP: 'British pound', USD: 'US dollar', EUR: 'Euro', CNY: 'Chinese yuan',
    CAD: 'Canadian dollar', AUD: 'Australian dollar', JPY: 'Japanese yen',
    CHF: 'Swiss franc', SEK: 'Swedish krona', PLN: 'Polish złoty',
    NZD: 'New Zealand dollar', HKD: 'Hong Kong dollar', SGD: 'Singapore dollar',
    KRW: 'South Korean won',
  };
  // Approximate built-in rates: units of each currency per 1 USD.
  // These are editable estimates in Settings, not a live FX feed.
  const DEFAULT_RATES = {
    USD: 1, GBP: 0.79, EUR: 0.92, CNY: 7.25, CAD: 1.36, AUD: 1.52,
    JPY: 155, CHF: 0.88, SEK: 10.4, PLN: 4.0, NZD: 1.67, HKD: 7.8,
    SGD: 1.34, KRW: 1360,
  };
  const COUNTRY_CODES = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(/\s+/);

  // Popular shopping agents with editable estimate presets.
  // feePct: service fee % of item subtotal. domesticCny: typical domestic
  // shipping per parcel in CNY. firstKgUsd / addKgUsd: international
  // shipping estimate for the first kg and each additional kg, in USD.
  // insurancePct: optional insurance % of (items + international shipping).
  // These are starting estimates only — edit them to match your agent's
  // actual quote. They are not live or official pricing.
  // Verified open/operating in Dec 2026 status checks. Closed agents
  // (e.g. Pandabuy, Wegobuy, Mulebuy, Hoobuy, CNFans, ACBuy, AllChinaBuy,
  // Hagobuy, Joyabuy-now-Joyagoo) are deliberately excluded.
  const AGENT_ROWS = [
    ['basetao', 'Basetao', 5, 0, 15, 7.5, 0],
    ['cnshopper', 'CNShopper', 0, 0, 16, 8, 0],
    ['cssbuy', 'CSSBuy', 6, 0, 16, 8, 0],
    ['eastmallbuy', 'EastMallBuy', 0, 0, 15, 7.5, 0],
    ['fishgoo', 'Fishgoo', 0, 0, 16, 8, 0],
    ['gtbuy', 'GTBuy', 0, 0, 15.5, 7.8, 0],
    ['hipobuy', 'Hipobuy', 0, 0, 15, 7.5, 0],
    ['hubbuy', 'Hubbuy', 0, 0, 15.5, 7.8, 0],
    ['itaobuy', 'iTaoBuy', 0, 0, 16, 8, 0],
    ['joyagoo', 'Joyagoo', 0, 0, 16, 8, 0],
    ['kakobuy', 'KakoBuy', 0, 8, 15, 7.5, 0],
    ['litbuy', 'Litbuy', 0, 0, 15, 7.5, 0],
    ['lovegobuy', 'LoveGoBuy', 0, 0, 15.5, 7.8, 0],
    ['mycnbox', 'MyCNBox', 0, 0, 16, 8, 0],
    ['oopbuy', 'Oopbuy', 0, 8, 15, 7.5, 0],
    ['ootdbuy', 'OOTDBuy', 0, 0, 15, 7.5, 0],
    ['orientdig', 'OrientDig', 0, 0, 15, 7.5, 0],
    ['parcelup', 'ParcelUp', 10, 0, 16, 8, 0],
    ['ponybuy', 'PonyBuy', 0, 0, 15.5, 7.8, 0],
    ['rizzitgo', 'RizzitGo', 0, 0, 15, 7.5, 0],
    ['sugargoo', 'Sugargoo', 0, 8, 17, 8.5, 0],
    ['superbuy', 'Superbuy', 0, 10, 19, 9.5, 0],
    ['tangbuy', 'TangBuy', 0, 0, 15, 7.5, 0],
    ['usfans', 'USFans', 0, 0, 15.5, 7.8, 0],
    ['vigorbuy', 'VigorBuy', 0, 0, 15, 7.5, 0],
    ['yoybuy', 'Yoybuy', 0, 0, 18, 9, 0],
    ['zentbuy', 'ZentBuy', 0, 0, 15, 7.5, 0],
  ];
  // Catalogue records are not unique products: the same item appears as
  // several records (different ids/prices) with identical or near-identical
  // names, and sometimes the same image. Shelves therefore dedupe on id,
  // normalized name, and image — within a shelf and across shelves sharing
  // one `seen` set.
  const normalizeShelfName = (value) =>
    String(value ?? '')
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  const normalizeShelfImage = (value) =>
    String(value ?? '').trim().toLowerCase().split(/[?#]/)[0];
  // Take up to `limit` items not already in `seen`, recording the taken
  // items' id/name/image keys so home shelves never repeat the same
  // product. Order is the caller's (already sorted) order; shelves only
  // backfill with repeats if the caller passes a pool that is already
  // exhausted, which home avoids by passing full sorted pools.
  const takeDistinctShelfItems = (items, seen, limit) => {
    const out = [];
    for (const item of Array.isArray(items) ? items : []) {
      if (out.length >= limit) break;
      if (!item || item.id === undefined || item.id === null) continue;
      const idKey = String(item.id);
      const nameKey = normalizeShelfName(item.name || item.title);
      const imageKey = normalizeShelfImage(item.img || item.image || item.imageUrl);
      if (seen.has(idKey) || seen.has(`id:${idKey}`)) continue;
      if (nameKey && seen.has(`name:${nameKey}`)) continue;
      if (imageKey && seen.has(`img:${imageKey}`)) continue;
      seen.add(idKey);
      seen.add(`id:${idKey}`);
      if (nameKey) seen.add(`name:${nameKey}`);
      if (imageKey) seen.add(`img:${imageKey}`);
      out.push(item);
    }
    return out;
  };
  const AGENTS = AGENT_ROWS.map(([id, name, feePct, domesticCny, firstKgUsd, addKgUsd, insurancePct]) => ({
    id, name, feePct, domesticCny, firstKgUsd, addKgUsd, insurancePct,
  }));

  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
    );
  const storageRead = (key, fallback) => {
    try {
      const value = localStorage.getItem(`qcv2-${key}`);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  };
  const storageWrite = (key, value) => {
    try {
      localStorage.setItem(`qcv2-${key}`, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };
  const defaultPreferences = () => ({
    currency: 'GBP',
    destinationCountry: '',
    region: '',
    postcode: '',
    legacyCurrency: 'USD',
    fxRates: {},
    fxDefaults: {},
  });
  const getPreferences = () => {
    const saved = storageRead('preferences', {});
    const preferences = { ...defaultPreferences(), ...(saved && typeof saved === 'object' ? saved : {}) };
    if (!CURRENCIES.includes(preferences.currency)) preferences.currency = 'GBP';
    if (!CURRENCIES.includes(preferences.legacyCurrency)) preferences.legacyCurrency = 'USD';
    preferences.fxRates = preferences.fxRates && typeof preferences.fxRates === 'object' ? preferences.fxRates : {};
    preferences.fxDefaults = preferences.fxDefaults && typeof preferences.fxDefaults === 'object' ? preferences.fxDefaults : {};
    return preferences;
  };
  const effectiveRates = (preferences = getPreferences()) => {
    const rates = { ...DEFAULT_RATES };
    for (const [code, value] of Object.entries(preferences.fxDefaults || {})) {
      const rate = Number(value);
      if (CURRENCIES.includes(code) && Number.isFinite(rate) && rate > 0) rates[code] = rate;
    }
    return rates;
  };
  const formatCurrency = (amount, currency) => {
    const value = Number(amount);
    if (!Number.isFinite(value)) return '—';
    if (!currency) return value.toFixed(2);
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
    } catch {
      return `${currency} ${value.toFixed(2)}`;
    }
  };
  // Convert using a user-saved direct rate if present, otherwise the
  // built-in approximate rates (via USD). preferences may be passed for tests.
  const convertAmount = (amount, fromCurrency, toCurrency, manualRates = {}, preferences = null) => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) return null;
    if (!CURRENCIES.includes(fromCurrency) || !CURRENCIES.includes(toCurrency)) return null;
    if (fromCurrency === toCurrency) return value;
    const direct = Number((manualRates || {})[`${fromCurrency}:${toCurrency}`]);
    if (Number.isFinite(direct) && direct > 0) return value * direct;
    const rates = preferences ? effectiveRates(preferences) : { ...DEFAULT_RATES, ...(manualRates && manualRates.__pivot ? manualRates.__pivot : {}) };
    if (!rates[fromCurrency] || !rates[toCurrency]) return null;
    return (value / rates[fromCurrency]) * rates[toCurrency];
  };
  const productSource = (product = {}, preferences = getPreferences()) => ({
    amount: Number(product.sourceAmount ?? product.originalAmount ?? product.price ?? 0),
    currency: product.sourceCurrency || product.originalCurrency || product.currency || preferences.legacyCurrency || 'USD',
  });
  const formatProductPrice = (product = {}, preferences = getPreferences()) => {
    const prefs = { ...defaultPreferences(), ...preferences };
    const { amount, currency } = productSource(product, prefs);
    if (!Number.isFinite(amount)) return 'Price unavailable';
    if (!CURRENCIES.includes(currency)) return formatCurrency(amount, currency);
    const converted = convertAmount(amount, currency, prefs.currency, prefs.fxRates, prefs);
    if (converted === null) return formatCurrency(amount, currency);
    if (currency === prefs.currency) return formatCurrency(converted, prefs.currency);
    return `${formatCurrency(converted, prefs.currency)} · ${formatCurrency(amount, currency)}`;
  };
  const parseDecimal = (raw, { required = false, label = 'Value' } = {}) => {
    let value = String(raw ?? '').trim();
    if (!value) return required ? { error: `${label} is required.` } : { value: 0 };
    if (value.includes(',') && value.includes('.')) {
      value = value.lastIndexOf(',') > value.lastIndexOf('.')
        ? value.replace(/\./g, '').replace(',', '.')
        : value.replace(/,/g, '');
    } else if (value.includes(',')) {
      value = value.replace(',', '.');
    }
    if (!/^-?\d+(?:\.\d+)?$/.test(value)) return { error: `${label} must be a valid number.` };
    const number = Number(value);
    if (!Number.isFinite(number)) return { error: `${label} must be a valid number.` };
    if (number < 0) return { error: `${label} cannot be negative.` };
    return { value: number };
  };

  const getAgentRates = () => {
    const saved = storageRead('agent-rates', {});
    return saved && typeof saved === 'object' ? saved : {};
  };
  const agentPreset = (agentId, overrides = null) => {
    const agent = AGENTS.find((item) => item.id === agentId) || AGENTS[0];
    const saved = (overrides || getAgentRates())[agent.id] || {};
    const preset = { ...agent };
    for (const key of ['feePct', 'domesticCny', 'firstKgUsd', 'addKgUsd', 'insurancePct']) {
      const value = Number(saved[key]);
      if (Number.isFinite(value) && value >= 0) preset[key] = value;
    }
    preset.customised = Object.keys(saved).length > 0;
    return preset;
  };

  // Simple agent-based landed-cost estimate. All money lines are returned
  // converted into the display currency.
  const calculateAgentShipping = (input = {}, preferences = getPreferences(), overrides = null) => {
    const prefs = { ...defaultPreferences(), ...preferences };
    const errors = [];
    const preset = agentPreset(input.agentId, overrides);
    const country = String(input.country || '').trim();
    if (!country) errors.push('Choose a destination country.');
    const weight = parseDecimal(input.weightKg, { required: true, label: 'Parcel weight' });
    if (weight.error) errors.push(weight.error);
    else if (weight.value <= 0) errors.push('Parcel weight must be greater than zero.');
    else if (weight.value > 100) errors.push('Parcel weight looks too high — check it is in kilograms.');
    const subtotal = parseDecimal(input.subtotal, { required: true, label: 'Item subtotal' });
    if (subtotal.error) errors.push(subtotal.error);
    const subtotalCurrency = CURRENCIES.includes(input.subtotalCurrency) ? input.subtotalCurrency : 'CNY';
    const quantity = parseDecimal(input.quantity ?? '1', { required: true, label: 'Item quantity' });
    if (quantity.error) errors.push(quantity.error);
    else if (!Number.isInteger(quantity.value) || quantity.value < 1) errors.push('Item quantity must be a whole number greater than zero.');
    const customs = parseDecimal(input.customs, { label: 'Customs / VAT estimate' });
    if (customs.error) errors.push(customs.error);
    if (errors.length) return { valid: false, errors, lines: [], total: null, perItem: null, preset };

    const display = prefs.currency;
    const conv = (amount, from) => convertAmount(amount, from, display, prefs.fxRates, prefs) ?? 0;
    const items = conv(subtotal.value, subtotalCurrency);
    const serviceFee = items * (preset.feePct / 100);
    const domestic = conv(preset.domesticCny, 'CNY');
    const extraKg = Math.max(0, weight.value - 1);
    const internationalUsd = preset.firstKgUsd + preset.addKgUsd * extraKg;
    const international = conv(internationalUsd, 'USD');
    const insurance = (items + international) * (preset.insurancePct / 100);
    const customsConverted = conv(customs.value, display);
    const lines = [
      { key: 'items', label: 'Items', amount: items, note: `${formatCurrency(subtotal.value, subtotalCurrency)} item subtotal` },
      { key: 'serviceFee', label: `${preset.name} service fee`, amount: serviceFee, note: `${preset.feePct}% of items` },
      { key: 'domestic', label: 'Domestic shipping (China)', amount: domestic, note: `${formatCurrency(preset.domesticCny, 'CNY')} estimate` },
      { key: 'international', label: 'International shipping', amount: international, note: `${weight.value} kg · first kg ${formatCurrency(preset.firstKgUsd, 'USD')}, then ${formatCurrency(preset.addKgUsd, 'USD')}/kg` },
      { key: 'insurance', label: 'Insurance', amount: insurance, note: `${preset.insurancePct}% of items + international shipping` },
      { key: 'customs', label: 'Customs / VAT (your estimate)', amount: customsConverted, note: customs.value ? 'Entered by you' : 'Not included — add your own estimate if needed' },
    ].filter((line) => line.amount > 0 || line.key === 'items' || line.key === 'international');
    const total = lines.reduce((sum, line) => sum + line.amount, 0);
    return {
      valid: true, errors: [], country, currency: display, weightKg: weight.value,
      quantity: quantity.value, lines, total, perItem: total / quantity.value, preset,
    };
  };

  // Legacy manual-lines calculator, kept for compatibility. Conversion now
  // uses built-in approximate rates when no manual rate is saved.
  const calculateShipping = (input = {}, manualRates = {}) => {
    const errors = [];
    const country = String(input.country || '').trim();
    const targetCurrency = String(input.currency || '').trim();
    if (!country) errors.push('Choose a destination country.');
    if (!CURRENCIES.includes(targetCurrency)) errors.push('Choose a preferred currency.');
    const weightResult = parseDecimal(input.weightKg, { required: true, label: 'Parcel weight' });
    if (weightResult.error) errors.push(weightResult.error);
    else if (weightResult.value <= 0) errors.push('Parcel weight must be greater than zero.');
    const quantityResult = parseDecimal(input.quantity, { required: true, label: 'Item quantity' });
    if (quantityResult.error) errors.push(quantityResult.error);
    else if (!Number.isInteger(quantityResult.value) || quantityResult.value < 1) {
      errors.push('Item quantity must be a whole number greater than zero.');
    }
    const lineDefinitions = [
      { key: 'subtotal', label: 'Item subtotal', required: true, currencyRequired: true },
      { key: 'internationalShipping', label: 'International shipping', required: true, currencyRequired: true },
      { key: 'domesticShipping', label: 'Domestic / agent shipping', required: false },
      { key: 'serviceFee', label: 'Service / agent fee', required: false },
      { key: 'insurance', label: 'Insurance', required: false },
      { key: 'customs', label: 'Customs / VAT / import charges', required: false },
    ];
    const lines = lineDefinitions.map((definition) => {
      const parsed = parseDecimal(input[definition.key], { required: definition.required, label: definition.label });
      if (parsed.error) errors.push(parsed.error);
      const amount = parsed.value ?? 0;
      const currency = String(input[`${definition.key}Currency`] || '').trim();
      if ((definition.currencyRequired || amount > 0) && !CURRENCIES.includes(currency)) {
        errors.push(`Choose a currency for ${definition.label.toLowerCase()}.`);
      }
      return { ...definition, amount, currency };
    });
    if (errors.length) return { valid: false, errors, lines: [], total: null, perItem: null };
    const convertedLines = lines.map((line) => ({
      ...line,
      converted: line.amount === 0 && !line.currency ? 0 : convertAmount(line.amount, line.currency, targetCurrency, manualRates),
    }));
    const missingRates = convertedLines.filter((line) => line.converted === null)
      .map((line) => ({ label: line.label, from: line.currency, to: targetCurrency }));
    const total = missingRates.length ? null : convertedLines.reduce((sum, line) => sum + line.converted, 0);
    return {
      valid: true, errors: [], country, currency: targetCurrency,
      weightKg: weightResult.value, quantity: quantityResult.value,
      lines: convertedLines, missingRates, total,
      perItem: total === null ? null : total / quantityResult.value,
    };
  };

  const listCountries = () => {
    let displayNames;
    try {
      displayNames = new Intl.DisplayNames([navigator.language || 'en'], { type: 'region' });
    } catch {
      displayNames = new Intl.DisplayNames(['en'], { type: 'region' });
    }
    return COUNTRY_CODES.map((code) => ({ code, name: displayNames.of(code) || code }))
      .sort((a, b) => a.name.localeCompare(b.name));
  };
  const countryName = (code) => listCountries().find((country) => country.code === code)?.name || code;
  const currencyOptions = (selected) => CURRENCIES.map((currency) =>
    `<option value="${currency}"${selected === currency ? ' selected' : ''}>${currency} — ${currencyNames[currency]}</option>`,
  ).join('');
  const countryOptions = (selected) => `<option value="">Choose a country</option>${listCountries().map(({ code, name }) =>
    `<option value="${code}"${selected === code ? ' selected' : ''}>${escapeHtml(name)}</option>`,
  ).join('')}`;

  const renderSettings = () => {
    const preferences = getPreferences();
    const rates = effectiveRates(preferences);
    const rateRows = CURRENCIES.filter((code) => code !== 'USD').map((code) => `
      <label class="qcv-rate-edit"><span>1 USD =</span>
        <input type="text" inputmode="decimal" data-fx-pivot="${code}" value="${rates[code]}"
          aria-label="Approximate rate: units of ${code} per 1 USD" />
        <span>${code}${preferences.fxDefaults[code] ? ' <small>(edited)</small>' : ''}</span>
      </label>`).join('');
    return `<div class="qeyebrow">PREFERENCES</div><h1>Settings</h1>
      <p>Choose your display currency and delivery location. Prices across QC Vault convert straight away.</p>
      <section class="qpanel">
        <h2>Currency</h2>
        <div class="qcv-settings-grid">
          <label class="qcv-field">Display currency
            <select id="settings-currency" data-testid="select-display-currency">${currencyOptions(preferences.currency)}</select>
          </label>
          <label class="qcv-field">Currency for older catalogue prices
            <select id="settings-legacy-currency" data-testid="select-legacy-currency">${currencyOptions(preferences.legacyCurrency)}</select>
          </label>
        </div>
        <p class="qcv-muted">Changing the display currency applies immediately everywhere — product cards, product pages and the shipping calculator. Older catalogue records without a currency are treated as the currency chosen above. Preferences are saved in this browser.</p>
        <h3>Approximate exchange rates</h3>
        <p class="qcv-muted">Built-in approximate rates are used so prices always convert. They are estimates, not a live FX feed — edit any rate to match your own, or reset to the defaults.</p>
        <div class="qcv-rate-grid">${rateRows}</div>
        <div class="qcv-shipping-actions">
          <button class="qbtn primary" type="button" data-action="fx-pivot-save">Save rates</button>
          <button class="qbtn" type="button" data-action="fx-reset">Reset rates to defaults</button>
        </div>
      </section>
      <section class="qpanel">
        <h2>Delivery</h2>
        <div class="qcv-settings-grid">
          <label class="qcv-field">Delivery destination country
            <select id="settings-country" data-testid="select-destination-country">${countryOptions(preferences.destinationCountry)}</select>
          </label>
          <label class="qcv-field">Region or state (optional)
            <input id="settings-region" data-testid="input-destination-region" type="text" value="${escapeHtml(preferences.region)}" autocomplete="address-level1" />
          </label>
          <label class="qcv-field">Postcode (optional)
            <input id="settings-postcode" data-testid="input-destination-postcode" type="text" value="${escapeHtml(preferences.postcode)}" autocomplete="postal-code" />
          </label>
        </div>
        <button class="qbtn primary" type="button" data-action="settings-save">Save delivery preferences</button>
      </section>
      <section class="qpanel">
        <h2>Local data controls</h2>
        <p>Catalogue imports, saved items, QC image references, outfits, watchlists, agent rates and notifications remain in this browser.</p>
        <button class="qbtn" data-action="export-json">Export all catalogue data</button>
        <button class="qbtn" data-action="clear-saved">Clear saved products</button>
        <button class="qbtn" data-action="clear-imports">Remove imported products</button>
        <div class="qnotice">Clearing browser storage or changing devices may remove local data. Export a backup first.</div>
      </section>`;
  };

  const defaultCalculation = () => {
    const preferences = getPreferences();
    const saved = storageRead('shipping-calculation', {});
    const base = {
      agentId: 'kakobuy',
      country: preferences.destinationCountry,
      currency: preferences.currency,
      weightKg: '',
      subtotal: '',
      subtotalCurrency: 'CNY',
      quantity: '1',
      customs: '',
    };
    const state = { ...base, ...(saved && typeof saved === 'object' ? saved : {}) };
    if (!AGENTS.some((agent) => agent.id === state.agentId)) state.agentId = 'kakobuy';
    if (!CURRENCIES.includes(state.subtotalCurrency)) state.subtotalCurrency = 'CNY';
    if (!state.country) state.country = preferences.destinationCountry;
    state.currency = preferences.currency;
    return state;
  };
  const saveCalculation = (state) => storageWrite('shipping-calculation', state);
  const readShippingForm = () => {
    const state = { ...defaultCalculation() };
    const ids = ['agentId', 'country', 'weightKg', 'subtotal', 'subtotalCurrency', 'quantity', 'customs'];
    ids.forEach((id) => {
      const element = document.getElementById(`ship-${id}`);
      if (element) state[id] = element.value;
    });
    state.currency = getPreferences().currency;
    return state;
  };

  const renderShipping = () => {
    const preferences = getPreferences();
    const state = defaultCalculation();
    const preset = agentPreset(state.agentId);
    const agentOptions = AGENTS.map((agent) =>
      `<option value="${agent.id}"${state.agentId === agent.id ? ' selected' : ''}>${escapeHtml(agent.name)}${getAgentRates()[agent.id] ? ' (your rates)' : ''}</option>`,
    ).join('');
    const rateField = (id, label, value, hint) => `
      <label class="qcv-field">${label}
        <input id="agent-${id}" type="text" inputmode="decimal" value="${escapeHtml(value)}" autocomplete="off" />
        <small class="qcv-muted">${hint}</small>
      </label>`;
    return `<div class="qeyebrow">ESTIMATE TOOL</div><h1>Shipping calculator</h1>
      <p>Pick your agent, enter the parcel weight and item subtotal — everything else is prefilled from that agent's preset. The total updates as you type.</p>
      <div class="qnotice" role="status">Agent presets are editable estimates to get you started, not live quotes or official pricing. Check your agent's actual rates and edit them below; your edits are saved per agent in this browser. Agent operating status checked Dec 2026 — agents can close suddenly, so confirm your agent is still operating before sending money. Totals are shown in ${preferences.currency} (change it in <button type="button" class="qcv-inline-link" data-route="settings">Settings</button>).</div>
      <form id="qcv-shipping-form" novalidate>
        <section class="qpanel">
          <div class="qcv-shipping-grid">
            <label class="qcv-field">Shopping agent (${AGENTS.length} agents)
              <input id="ship-agent-search" type="search" placeholder="Search agents…" autocomplete="off" aria-label="Search agents" />
              <select id="ship-agentId" data-testid="select-agent" size="1">${agentOptions}</select>
            </label>
            <label class="qcv-field">Destination country
              <select id="ship-country" data-testid="select-shipping-country" required>${countryOptions(state.country)}</select>
            </label>
            <label class="qcv-field">Parcel weight (kg)
              <input id="ship-weightKg" data-testid="input-ship-weightKg" type="text" inputmode="decimal" placeholder="e.g. 1.25" value="${escapeHtml(state.weightKg)}" required aria-required="true" autocomplete="off" />
            </label>
            <label class="qcv-field">Item subtotal
              <input id="ship-subtotal" data-testid="input-ship-subtotal" type="text" inputmode="decimal" placeholder="e.g. 350" value="${escapeHtml(state.subtotal)}" required aria-required="true" autocomplete="off" />
            </label>
            <label class="qcv-field">Subtotal currency
              <select id="ship-subtotalCurrency" data-testid="select-subtotal-currency">${currencyOptions(state.subtotalCurrency)}</select>
            </label>
            <label class="qcv-field">Item quantity
              <input id="ship-quantity" data-testid="input-ship-quantity" type="text" inputmode="numeric" value="${escapeHtml(state.quantity)}" autocomplete="off" />
            </label>
          </div>
        </section>
        <section class="qpanel qcv-result-panel" id="shipping-result" aria-live="polite"></section>
        <details class="qpanel qcv-quote-editor" id="agent-rates-editor">
          <summary>Advanced — edit ${escapeHtml(preset.name)} rates${preset.customised ? ' (customised)' : ''}</summary>
          <p class="qcv-muted">These values drive the estimate above. Save your own to match a real quote from ${escapeHtml(preset.name)}.</p>
          <div class="qcv-shipping-grid">
            ${rateField('feePct', 'Service fee (% of items)', preset.feePct, 'Many agents charge 0%')}
            ${rateField('domesticCny', 'Domestic shipping (CNY per parcel)', preset.domesticCny, 'Seller to agent warehouse')}
            ${rateField('firstKgUsd', 'International shipping, first kg (USD)', preset.firstKgUsd, 'Estimate for your destination line')}
            ${rateField('addKgUsd', 'Each additional kg (USD)', preset.addKgUsd, 'Charged pro-rata by weight')}
            ${rateField('insurancePct', 'Insurance (% of items + intl. shipping)', preset.insurancePct, '0 if you do not insure')}
            <label class="qcv-field">Customs / VAT estimate (${preferences.currency}, optional)
              <input id="ship-customs" data-testid="input-ship-customs" type="text" inputmode="decimal" placeholder="0.00" value="${escapeHtml(state.customs)}" autocomplete="off" />
              <small class="qcv-muted">QC Vault does not calculate taxes — enter your own estimate if you want it included.</small>
            </label>
          </div>
          <div class="qcv-shipping-actions">
            <button class="qbtn primary" type="button" data-action="agent-rates-save">Save ${escapeHtml(preset.name)} rates</button>
            <button class="qbtn" type="button" data-action="agent-rates-reset">Reset to preset</button>
            <button class="qbtn ghost" type="button" data-action="shipping-reset">Reset calculator</button>
          </div>
        </details>
      </form>`;
  };

  const renderResult = (container, state) => {
    if (!container) return null;
    const preferences = getPreferences();
    const ready = String(state.weightKg || '').trim() && String(state.subtotal || '').trim() && state.country;
    if (!ready) {
      container.innerHTML = `<h2>Your estimate</h2><p class="qcv-muted">${state.country ? 'Enter the parcel weight and item subtotal and your total will appear here instantly.' : 'Choose a destination country, then enter the parcel weight and item subtotal.'}</p>`;
      return null;
    }
    const result = calculateAgentShipping(state, preferences);
    if (!result.valid) {
      container.innerHTML = `<h2>Your estimate</h2><div class="qnotice" role="alert"><b>Check these inputs:</b><ul>${result.errors.map((error) => `<li>${escapeHtml(error)}</li>`).join('')}</ul></div>`;
      return result;
    }
    const rows = result.lines.map((line) => `
      <div class="qcv-breakdown-row"><span>${escapeHtml(line.label)}<small>${escapeHtml(line.note)}</small></span><b>${formatCurrency(line.amount, result.currency)}</b></div>`).join('');
    container.innerHTML = `
      <div class="qcv-total-hero"><span>Estimated total with ${escapeHtml(result.preset.name)}</span>
        <b>${formatCurrency(result.total, result.currency)}</b>
        <small>${formatCurrency(result.perItem, result.currency)} per item · ${result.quantity} item(s) · ${result.weightKg} kg to ${escapeHtml(countryName(result.country))}</small>
      </div>
      <div class="qcv-breakdown">${rows}</div>
      <p class="qcv-estimate-disclaimer">Estimate using ${result.preset.customised ? 'your saved' : 'preset'} ${escapeHtml(result.preset.name)} rates and approximate exchange rates. Not a live quote — confirm the final price with your agent before shipping.</p>`;
    return result;
  };
  const renderStoredCalculation = (state = defaultCalculation()) =>
    renderResult(document.getElementById('shipping-result'), state);

  const toast = (message) => {
    const element = document.querySelector('#qcv-functional .qtoast');
    if (!element) return;
    element.textContent = message;
    element.classList.add('show');
    clearTimeout(element._qcvTimer);
    element._qcvTimer = setTimeout(() => element.classList.remove('show'), 2600);
  };
  const renderSettingsPage = () => {
    const page = document.querySelector('#qcv-functional [data-page="settings"]');
    if (page) page.innerHTML = renderSettings();
  };
  const renderShippingPage = () => {
    const page = document.querySelector('#qcv-functional [data-page="shipping"]');
    if (page) {
      page.innerHTML = renderShipping();
      renderStoredCalculation();
    }
  };
  const notifyPreferencesChanged = () => {
    document.dispatchEvent(new CustomEvent('qcv-preferences-changed'));
  };
  const prefillFromProduct = (product) => {
    if (!product) return;
    const state = defaultCalculation();
    const source = productSource(product);
    state.subtotal = String(source.amount);
    state.subtotalCurrency = CURRENCIES.includes(source.currency) ? source.currency : 'USD';
    state.quantity = '1';
    saveCalculation(state);
  };


  // ---- Discovery: researched legitimate products (separate from the
  // QC-reference catalogue). Data lazy-loads from /discovery.json, generated
  // by scripts/build-discovery.mjs from the research dataset.
  const DISCOVERY_PAGE_SIZE = 48;
  // Clothing is the focus: Discovery opens on Clothing, and the user can
  // still tap All or any other category chip.
  const DISCOVERY_DEFAULT_CATEGORY = 'Clothing';
  const DISCOVERY_QUALITY = {
    A: 'Independently verified',
    B: 'Partially supported',
    C: 'Seller-provided',
    D: 'No evidence found',
  };
  const discoveryState = {
    status: 'idle', // idle | loading | ready | error
    products: [], target: 10000, researchDates: [],
    query: '', category: DISCOVERY_DEFAULT_CATEGORY, quality: 'All', sort: 'name', shown: DISCOVERY_PAGE_SIZE,
  };
  const discoveryPriceValue = (product, preferences = getPreferences()) => {
    const amount = Number(product?.price);
    if (!Number.isFinite(amount) || amount <= 0 || !product?.currency) return null;
    // Comparable value in the display currency via the existing approximate
    // rates; currencies without a rate sort after convertible prices.
    const converted = convertAmount(amount, product.currency, preferences.currency, preferences.fxRates, preferences);
    return converted === null ? null : converted;
  };
  const filterDiscovery = (products, filters = {}, preferences = getPreferences()) => {
    const query = String(filters.query || '').trim().toLowerCase();
    const category = filters.category || 'All';
    const quality = filters.quality || 'All';
    const sort = filters.sort || 'name';
    const out = (Array.isArray(products) ? products : []).filter((product) => {
      if (category !== 'All' && product.category !== category) return false;
      if (quality !== 'All' && product.quality_classification !== quality) return false;
      if (query) {
        const haystack = [product.product_name, product.manufacturer, product.category,
          product.subcategory, product.product_type, product.model]
          .join(' ').toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
    if (sort === 'price-low' || sort === 'price-high') {
      const dir = sort === 'price-low' ? 1 : -1;
      out.sort((a, b) => {
        const av = discoveryPriceValue(a, preferences);
        const bv = discoveryPriceValue(b, preferences);
        if (av === null && bv === null) return String(a.product_name).localeCompare(String(b.product_name));
        if (av === null) return 1;
        if (bv === null) return -1;
        return dir * (av - bv) || String(a.product_name).localeCompare(String(b.product_name));
      });
    } else {
      out.sort((a, b) => String(a.product_name).localeCompare(String(b.product_name)));
    }
    return out;
  };
  const discoveryCategories = (products) => {
    const counts = new Map();
    for (const product of Array.isArray(products) ? products : []) {
      if (product.category) counts.set(product.category, (counts.get(product.category) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const discoveryPriceHtml = (product) => {
    const amount = Number(product.price);
    if (!Number.isFinite(amount) || amount <= 0) return 'Price not recorded';
    if (!product.currency) return `${amount.toFixed(2)} (currency not recorded)`;
    return formatProductPrice({ price: amount, sourceAmount: amount, sourceCurrency: product.currency });
  };
  const discoveryCard = (product) => {
    const quality = DISCOVERY_QUALITY[product.quality_classification] ? product.quality_classification : 'D';
    const initial = (String(product.product_name || 'Q').trim().match(/[A-Za-z0-9]/) || ['Q'])[0].toUpperCase();
    const image = product.main_image
      ? `<img src="${escapeHtml(product.main_image)}" alt="${escapeHtml(product.product_name)}" width="600" height="600" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display='none'">`
      : '';
    const review = product.independent_reviews
      ? `<a href="${escapeHtml(product.independent_reviews)}" target="_blank" rel="noopener noreferrer">Independent review ↗</a>` : '';
    const buy = product.product_url
      ? `<a href="${escapeHtml(product.product_url)}" target="_blank" rel="noopener noreferrer">View product ↗</a>` : '';
    return `<article class="qcard qdiscovery-card">
      <div class="qphoto"><span class="qimg-fallback" aria-hidden="true"><span class="qimg-initial">${escapeHtml(initial)}</span><small>No image available</small><small class="qimg-cat">${escapeHtml(product.category || 'Discovery')}</small></span>${image}<span class="qbadge" title="Quality evidence ${quality}: ${DISCOVERY_QUALITY[quality]}">Evidence ${quality}</span></div>
      <div class="qcardbody">
        <div class="qprice">${escapeHtml(discoveryPriceHtml(product))}</div>
        <h3><button type="button" class="qcard-title" data-action="discovery-detail" data-id="${escapeHtml(product.product_id)}">${escapeHtml(product.product_name)}</button></h3>
        <div class="qdiscovery-meta">${escapeHtml(product.manufacturer || 'Manufacturer not recorded')}${product.category ? ` · ${escapeHtml(product.category)}` : ''}${product.subcategory ? ` / ${escapeHtml(product.subcategory)}` : ''}</div>
        <div class="qdiscovery-meta">Source reliability: ${escapeHtml(product.source_reliability || 'not recorded')}${product.availability ? ` · ${escapeHtml(product.availability)}` : ''}</div>
        <div class="qdiscovery-links">${buy}${review}<button type="button" class="qcv-inline-link" data-action="discovery-detail" data-id="${escapeHtml(product.product_id)}">Details</button></div>
      </div></article>`;
  };
  const renderDiscoveryResults = () => {
    const host = document.getElementById('qdiscovery-results');
    const count = document.getElementById('qdiscovery-count');
    if (!host) return;
    const filtered = filterDiscovery(discoveryState.products, discoveryState);
    const visible = filtered.slice(0, discoveryState.shown);
    if (count) count.textContent = `${filtered.length} of ${discoveryState.products.length} researched products`;
    host.innerHTML = filtered.length
      ? `<div class="qgrid">${visible.map(discoveryCard).join('')}</div>` +
        (filtered.length > visible.length
          ? `<div class="qtoolbar"><button type="button" class="qbtn primary" data-action="discovery-more">Show more (${filtered.length - visible.length} remaining)</button></div>` : '')
      : `<div class="qempty" role="status"><b>No researched products match these filters.</b><br>Try a broader search or clear the category/quality filters.<br><button type="button" class="qbtn primary" data-action="discovery-clear">Clear filters</button></div>`;
  };
  const renderDiscovery = () => {
    const dates = discoveryState.researchDates.length ? discoveryState.researchDates.join(', ') : 'the research date shown on each record';
    if (discoveryState.status === 'loading' || discoveryState.status === 'idle') {
      return `<p>Loading researched products…</p><div class="qempty" role="status">Fetching the Discovery dataset. This only happens when you open this page.</div>`;
    }
    if (discoveryState.status === 'error') {
      return `<div class="qempty" role="alert"><b>Discovery products could not load.</b><br>You may be offline, or the dataset file is unavailable. The QC catalogue still works.<br><button type="button" class="qbtn primary" data-action="discovery-retry">Retry</button></div>`;
    }
    if (!discoveryState.products.length) {
      return `<div class="qempty" role="status"><b>No researched products yet.</b><br>Discovery records will appear here as research batches are added.</div>`;
    }
    const categories = discoveryCategories(discoveryState.products);
    // Clothing chip first (after All); counts are computed from the loaded
    // data so they can never go stale as new batches are added.
    const clothingCount = categories.find(([name]) => name === DISCOVERY_DEFAULT_CATEGORY)?.[1] || 0;
    const orderedCategories = [
      ...categories.filter(([name]) => name === DISCOVERY_DEFAULT_CATEGORY),
      ...categories.filter(([name]) => name !== DISCOVERY_DEFAULT_CATEGORY),
    ];
    const chips = [['All', discoveryState.products.length], ...orderedCategories]
      .map(([name, n]) => `<button type="button" class="qchip${discoveryState.category === name ? ' active' : ''}" data-action="discovery-category" data-cat="${escapeHtml(name)}" aria-pressed="${discoveryState.category === name}">${escapeHtml(name)} (${n})</button>`).join('');
    const qualityOptions = ['All', 'A', 'B', 'C', 'D']
      .map((q) => `<option value="${q}"${discoveryState.quality === q ? ' selected' : ''}>${q === 'All' ? 'All evidence levels' : `${q} — ${DISCOVERY_QUALITY[q]}`}</option>`).join('');
    return `<p><b>Clothing first:</b> ${clothingCount.toLocaleString()} clothing products, from ${discoveryState.products.length.toLocaleString()} researched products in total — growing toward ${discoveryState.target.toLocaleString()}. Discovery opens on Clothing; earlier research batches also included other categories, so tap <b>All</b> or another category chip to see those, while new batches are clothing-only. These are legitimate, original or unbranded products researched from manufacturer, retailer and review sources. They are <b>not</b> QC-photo listings, and no QC photographs or ratings are claimed for them.</p>
    <div class="qnotice"><b>Quality evidence:</b> A = independently verified · B = partially supported · C = seller-provided · D = no evidence found. Prices and availability were recorded on ${escapeHtml(dates)} and may have changed — confirm on the product page before buying. Converted prices use your approximate Settings rates; the original price is shown alongside.</div>
    <div class="qtoolbar qdiscovery-toolbar">
      <label class="qsr-only" for="qdiscovery-search">Search researched products</label>
      <input id="qdiscovery-search" type="search" placeholder="Search name, manufacturer or category" value="${escapeHtml(discoveryState.query)}">
      <label class="qsr-only" for="qdiscovery-quality">Filter by quality evidence</label>
      <select id="qdiscovery-quality">${qualityOptions}</select>
      <label class="qsr-only" for="qdiscovery-sort">Sort researched products</label>
      <select id="qdiscovery-sort">
        <option value="name"${discoveryState.sort === 'name' ? ' selected' : ''}>Sort: name</option>
        <option value="price-low"${discoveryState.sort === 'price-low' ? ' selected' : ''}>Price: low to high (converted)</option>
        <option value="price-high"${discoveryState.sort === 'price-high' ? ' selected' : ''}>Price: high to low (converted)</option>
      </select>
    </div>
    <div class="qchips-row" role="group" aria-label="Filter by category">${chips}</div>
    <div class="qmeta"><span id="qdiscovery-count" aria-live="polite"></span><span>Evidence level is about sources, not a product rating.</span></div>
    <div id="qdiscovery-results"></div>`;
  };
  const paintDiscovery = () => {
    const page = document.querySelector('[data-page="discovery"]');
    if (!page) return;
    const title = page.querySelector('.qdiscovery-body');
    if (title) title.innerHTML = renderDiscovery();
    if (discoveryState.status === 'ready') renderDiscoveryResults();
  };
  const loadDiscovery = async (force = false) => {
    if (discoveryState.status === 'loading') return;
    if (discoveryState.status === 'ready' && !force) { paintDiscovery(); return; }
    discoveryState.status = 'loading';
    paintDiscovery();
    try {
      const response = await fetch('/discovery.json', { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const products = Array.isArray(data) ? data : data.products;
      if (!Array.isArray(products)) throw new Error('Unexpected discovery data');
      discoveryState.products = products;
      discoveryState.target = Number(data.target) || 10000;
      discoveryState.researchDates = Array.isArray(data.research_dates) ? data.research_dates : [];
      discoveryState.status = 'ready';
    } catch {
      discoveryState.status = 'error';
    }
    paintDiscovery();
  };
  const discoveryDetailHtml = (product) => {
    const quality = DISCOVERY_QUALITY[product.quality_classification] ? product.quality_classification : 'D';
    const row = (label, value) => value ? `<p><b>${label}:</b> ${escapeHtml(value)}</p>` : '';
    const link = (label, url) => url ? `<p><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a></p>` : '';
    return `<h2>${escapeHtml(product.product_name)}</h2>
      <p class="qdiscovery-meta">${escapeHtml(product.manufacturer || '')}${product.model ? ` · ${escapeHtml(product.model)}` : ''} · ${escapeHtml([product.category, product.subcategory, product.product_type].filter(Boolean).join(' / '))}</p>
      <div class="qprice">${escapeHtml(discoveryPriceHtml(product))}</div>
      <p><span class="qbadge qdiscovery-badge" title="Quality evidence ${quality}: ${DISCOVERY_QUALITY[quality]}">Evidence ${quality} — ${DISCOVERY_QUALITY[quality]}</span></p>
      ${row('Description', product.description)}
      ${row('Materials', product.materials)}
      ${row('Construction', product.construction)}
      ${row('Colours', product.colours)}
      ${row('Sizes', product.sizes)}
      ${row('Dimensions', product.dimensions)}
      ${row('Availability (as researched)', product.availability)}
      ${row('Quality evidence', product.quality_evidence)}
      ${row('Source reliability', product.source_reliability)}
      ${row('Verification', product.verification_status)}
      ${row('Researched', product.research_date)}
      ${link('View product', product.product_url)}
      ${link('Independent review', product.independent_reviews)}
      ${product.source_url && product.source_url !== product.product_url ? link('Research source', product.source_url) : ''}
      ${link('Additional source', product.additional_sources)}
      <p class="qdiscovery-meta">Researched legitimate product — not a QC-photo listing. Confirm price, stock and details on the product page before buying.</p>`;
  };

  const handleAction = (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (![
      'settings-save', 'fx-pivot-save', 'fx-reset',
      'agent-rates-save', 'agent-rates-reset', 'shipping-reset',
      'discovery-category', 'discovery-more', 'discovery-clear',
      'discovery-retry', 'discovery-detail',
    ].includes(action)) return;
    event.preventDefault();
    event.stopImmediatePropagation();

    if (action === 'settings-save') {
      const preferences = getPreferences();
      preferences.destinationCountry = document.getElementById('settings-country')?.value || '';
      preferences.region = document.getElementById('settings-region')?.value.trim() || '';
      preferences.postcode = document.getElementById('settings-postcode')?.value.trim() || '';
      if (!storageWrite('preferences', preferences)) {
        toast('Could not save preferences. Browser storage may be full.');
        return;
      }
      const calculation = defaultCalculation();
      if (!calculation.country) calculation.country = preferences.destinationCountry;
      saveCalculation(calculation);
      toast('Delivery preferences saved on this device.');
      return;
    }
    if (action === 'fx-pivot-save') {
      const preferences = getPreferences();
      const next = {};
      let invalid = '';
      document.querySelectorAll('[data-fx-pivot]').forEach((input) => {
        const parsed = parseDecimal(input.value, { required: true, label: `${input.dataset.fxPivot} rate` });
        if (parsed.error || parsed.value <= 0) invalid = input.dataset.fxPivot;
        else if (parsed.value !== DEFAULT_RATES[input.dataset.fxPivot]) next[input.dataset.fxPivot] = parsed.value;
      });
      if (invalid) {
        toast(`Enter a valid rate greater than zero for ${invalid}.`);
        return;
      }
      preferences.fxDefaults = next;
      storageWrite('preferences', preferences);
      renderSettingsPage();
      notifyPreferencesChanged();
      toast('Exchange rates saved. Prices updated.');
      return;
    }
    if (action === 'fx-reset') {
      const preferences = getPreferences();
      preferences.fxDefaults = {};
      preferences.fxRates = {};
      storageWrite('preferences', preferences);
      renderSettingsPage();
      notifyPreferencesChanged();
      toast('Exchange rates reset to built-in approximations.');
      return;
    }
    if (action === 'agent-rates-save') {
      const state = readShippingForm();
      const values = {};
      for (const key of ['feePct', 'domesticCny', 'firstKgUsd', 'addKgUsd', 'insurancePct']) {
        const parsed = parseDecimal(document.getElementById(`agent-${key}`)?.value, { required: true, label: key });
        if (parsed.error) {
          toast('Agent rates must be valid numbers (0 or more).');
          return;
        }
        values[key] = parsed.value;
      }
      const all = getAgentRates();
      all[state.agentId] = values;
      if (!storageWrite('agent-rates', all)) {
        toast('Could not save agent rates. Browser storage may be full.');
        return;
      }
      saveCalculation(state);
      renderShippingPage();
      const editor = document.getElementById('agent-rates-editor');
      if (editor) editor.open = true;
      toast('Your agent rates are saved and applied.');
      return;
    }
    if (action === 'agent-rates-reset') {
      const state = readShippingForm();
      const all = getAgentRates();
      delete all[state.agentId];
      storageWrite('agent-rates', all);
      saveCalculation(state);
      renderShippingPage();
      const editor = document.getElementById('agent-rates-editor');
      if (editor) editor.open = true;
      toast('Agent rates reset to the preset estimate.');
      return;
    }
    if (action === 'discovery-category') {
      discoveryState.category = button.dataset.cat || 'All';
      discoveryState.shown = DISCOVERY_PAGE_SIZE;
      paintDiscovery();
      return;
    }
    if (action === 'discovery-more') {
      discoveryState.shown += DISCOVERY_PAGE_SIZE;
      renderDiscoveryResults();
      return;
    }
    if (action === 'discovery-clear') {
      discoveryState.query = ''; discoveryState.category = 'All';
      discoveryState.quality = 'All'; discoveryState.sort = 'name';
      discoveryState.shown = DISCOVERY_PAGE_SIZE;
      paintDiscovery();
      return;
    }
    if (action === 'discovery-retry') { loadDiscovery(true); return; }
    if (action === 'discovery-detail') {
      const product = discoveryState.products.find((p) => p.product_id === button.dataset.id);
      const content = document.getElementById('qmodalcontent');
      const modal = document.getElementById('qmodal');
      if (product && content && modal) {
        content.innerHTML = discoveryDetailHtml(product);
        modal.classList.add('open');
        const close = modal.querySelector('.qclose');
        if (close) close.focus();
      }
      return;
    }
    if (action === 'shipping-reset') {
      storageWrite('shipping-calculation', {});
      renderShippingPage();
      toast('Calculator reset. Your saved agent rates were kept.');
    }
  };

  const handleFormEvent = (event) => {
    const target = event.target;
    if (target.id === 'qdiscovery-search') {
      discoveryState.query = target.value;
      discoveryState.shown = DISCOVERY_PAGE_SIZE;
      renderDiscoveryResults();
      return;
    }
    if (target.id === 'qdiscovery-quality') {
      discoveryState.quality = target.value;
      discoveryState.shown = DISCOVERY_PAGE_SIZE;
      renderDiscoveryResults();
      return;
    }
    if (target.id === 'qdiscovery-sort') {
      discoveryState.sort = target.value;
      discoveryState.shown = DISCOVERY_PAGE_SIZE;
      renderDiscoveryResults();
      return;
    }
    if (target.id === 'settings-currency' || target.id === 'settings-legacy-currency') {
      const preferences = getPreferences();
      if (target.id === 'settings-currency' && CURRENCIES.includes(target.value)) {
        preferences.currency = target.value;
      }
      if (target.id === 'settings-legacy-currency' && CURRENCIES.includes(target.value)) {
        preferences.legacyCurrency = target.value;
      }
      storageWrite('preferences', preferences);
      const calculation = defaultCalculation();
      calculation.currency = preferences.currency;
      saveCalculation(calculation);
      renderSettingsPage();
      notifyPreferencesChanged();
      toast(`Prices now shown in ${preferences.currency}.`);
      return;
    }
    if (target.id === 'ship-agent-search') {
      const query = target.value.trim().toLowerCase();
      const select = document.getElementById('ship-agentId');
      if (select) {
        [...select.options].forEach((option) => {
          option.hidden = Boolean(query) && !option.textContent.toLowerCase().includes(query);
        });
        const firstVisible = [...select.options].find((option) => !option.hidden);
        if (firstVisible && select.selectedOptions[0]?.hidden) {
          select.value = firstVisible.value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      return;
    }
    if (!target.closest('#qcv-shipping-form')) return;
    const state = readShippingForm();
    saveCalculation(state);
    if (target.id === 'ship-agentId') {
      renderShippingPage();
      const search = document.getElementById('ship-agent-search');
      if (search) search.value = '';
      return;
    }
    renderResult(document.getElementById('shipping-result'), state);
  };

  const api = {
    CURRENCIES,
    DEFAULT_RATES,
    AGENTS,
    agentPreset,
    calculateAgentShipping,
    convertAmount,
    calculateShipping,
    formatCurrency,
    formatProductPrice,
    getPreferences,
    effectiveRates,
    renderSettings,
    renderShipping,
    renderStoredCalculation,
    takeDistinctShelfItems,
    filterDiscovery,
    discoveryCategories,
    discoveryPriceValue,
    renderDiscovery,
    loadDiscovery,
    discoveryState,
    DISCOVERY_DEFAULT_CATEGORY,
    normalizeShelfName,
    prefillFromProduct,
    getCalculation: () => storageRead('shipping-calculation', {}),
  };
  globalThis.QCVEnhancements = api;
  if (typeof document !== 'undefined') {
    document.dispatchEvent(new Event('qcv-enhancements-ready'));
    document.addEventListener('DOMContentLoaded', () => {
      const root = document.getElementById('qcv-functional');
      if (!root) return;
      root.addEventListener('click', handleAction, true);
      root.addEventListener('input', handleFormEvent);
      root.addEventListener('change', handleFormEvent);
      const pageHost = root.querySelector('#qpages');
      if (pageHost && !pageHost.querySelector('[data-page="shipping"]')) {
        pageHost.insertAdjacentHTML('beforeend', '<section class="qpage" data-page="shipping"></section>');
      }
      const activateShipping = (pushHistory = true) => {
        const page = root.querySelector('[data-page="shipping"]');
        if (!page) return;
        page.innerHTML = renderShipping();
        root.querySelectorAll('.qpage').forEach((item) => item.classList.toggle('active', item === page));
        const hero = root.querySelector('#qhero');
        if (hero) hero.style.display = 'none';
        root.querySelectorAll('.qcv-sidebar [data-route], .qmobile [data-route]').forEach((item) => {
          const on = item.dataset.route === 'shipping';
          item.classList.toggle('active', on);
          if (on) item.setAttribute('aria-current', 'page');
          else item.removeAttribute('aria-current');
        });
        root.querySelectorAll('[data-route]:not(.qcv-sidebtn)').forEach((item) => {
          if (!item.closest('.qmobile')) {
            item.classList.remove('active');
            item.removeAttribute('aria-current');
          }
        });
        document.title = 'QC Vault — Shipping calculator';
        if (pushHistory && location.hash !== '#/shipping') {
          history.pushState({ qcv: 'shipping' }, '', `${location.pathname}#/shipping`);
        }
        renderStoredCalculation();
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
      root.addEventListener('click', (event) => {
        const routeButton = event.target.closest('[data-route="shipping"]');
        if (routeButton) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (window.QCVCloseSidebar) window.QCVCloseSidebar();
          activateShipping(true);
          return;
        }
        const productButton = event.target.closest('[data-action="shipping-from-product"]');
        if (productButton) {
          event.preventDefault();
          event.stopImmediatePropagation();
          activateShipping(true);
        }
      }, true);
      const addProductCalculatorLink = () => {
        const detail = root.querySelector('[data-page="product"] .qdetail > div:last-child');
        if (!detail || detail.querySelector('[data-action="shipping-from-product"]')) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'qbtn';
        button.dataset.action = 'shipping-from-product';
        button.textContent = 'Estimate shipping';
        detail.append(button);
      };
      const productPage = root.querySelector('[data-page="product"]');
      if (productPage) {
        new MutationObserver(addProductCalculatorLink).observe(productPage, { childList: true, subtree: true });
        addProductCalculatorLink();
      }
      window.addEventListener('popstate', () => {
        if (location.hash === '#/shipping' || location.pathname.replace(/\/+$/, '').endsWith('/shipping')) {
          activateShipping(false);
        }
      });
      if (location.hash === '#/shipping' || location.pathname.replace(/\/+$/, '').endsWith('/shipping')) activateShipping(false);
    });
  }
})();
