(() => {
  'use strict';

  const CURRENCIES = ['GBP', 'USD', 'EUR', 'CNY', 'CAD', 'AUD', 'JPY'];
  const COUNTRY_CODES = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(/\s+/);
  const currencyNames = {
    GBP: 'British pound',
    USD: 'US dollar',
    EUR: 'Euro',
    CNY: 'Chinese yuan',
    CAD: 'Canadian dollar',
    AUD: 'Australian dollar',
    JPY: 'Japanese yen',
  };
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
    legacyCurrency: '',
    fxRates: {},
  });
  const getPreferences = () => {
    const saved = storageRead('preferences', {});
    const preferences = { ...defaultPreferences(), ...(saved && typeof saved === 'object' ? saved : {}) };
    if (!CURRENCIES.includes(preferences.currency)) preferences.currency = 'GBP';
    if (!CURRENCIES.includes(preferences.legacyCurrency)) preferences.legacyCurrency = '';
    preferences.fxRates = preferences.fxRates && typeof preferences.fxRates === 'object'
      ? preferences.fxRates
      : {};
    return preferences;
  };
  const formatCurrency = (amount, currency) => {
    const value = Number(amount);
    if (!Number.isFinite(value)) return '—';
    if (!currency) return value.toFixed(2);
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
      }).format(value);
    } catch {
      return `${currency} ${value.toFixed(2)}`;
    }
  };
  const convertAmount = (amount, fromCurrency, toCurrency, manualRates = {}) => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) return null;
    if (!CURRENCIES.includes(fromCurrency) || !CURRENCIES.includes(toCurrency)) return null;
    if (fromCurrency === toCurrency) return value;
    const rate = Number(manualRates[`${fromCurrency}:${toCurrency}`]);
    return Number.isFinite(rate) && rate > 0 ? value * rate : null;
  };
  const productSource = (product = {}, preferences = getPreferences()) => ({
    amount: Number(product.sourceAmount ?? product.originalAmount ?? product.price ?? 0),
    currency: product.sourceCurrency || product.originalCurrency || product.currency || preferences.legacyCurrency || '',
  });
  const formatProductPrice = (product = {}, preferences = getPreferences()) => {
    const { amount, currency } = productSource(product, preferences);
    if (!Number.isFinite(amount)) return 'Price unavailable';
    if (!currency) {
      return `${preferences.currency} unavailable · ${amount.toFixed(2)} source currency unknown`;
    }
    if (!CURRENCIES.includes(currency)) {
      return `${preferences.currency} unavailable · ${formatCurrency(amount, currency)} source (rate not supported)`;
    }
    const converted = convertAmount(amount, currency, preferences.currency, preferences.fxRates);
    if (converted === null) {
      return `${preferences.currency} unavailable · ${formatCurrency(amount, currency)} source`;
    }
    if (currency === preferences.currency) return formatCurrency(converted, preferences.currency);
    return `${formatCurrency(converted, preferences.currency)} · manual FX from ${formatCurrency(amount, currency)}`;
  };
  const parseDecimal = (raw, { required = false, label = 'Value' } = {}) => {
    let value = String(raw ?? '').trim();
    if (!value) return required ? { error: `${label} is required.` } : { value: 0 };
    if (value.includes(',') && value.includes('.')) {
      if (value.lastIndexOf(',') > value.lastIndexOf('.')) {
        value = value.replace(/\./g, '').replace(',', '.');
      } else {
        value = value.replace(/,/g, '');
      }
    } else if (value.includes(',')) {
      value = value.replace(',', '.');
    }
    if (!/^-?\d+(?:\.\d+)?$/.test(value)) return { error: `${label} must be a valid number.` };
    const number = Number(value);
    if (!Number.isFinite(number)) return { error: `${label} must be a valid number.` };
    if (number < 0) return { error: `${label} cannot be negative.` };
    return { value: number };
  };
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
      const parsed = parseDecimal(input[definition.key], {
        required: definition.required,
        label: definition.label,
      });
      if (parsed.error) errors.push(parsed.error);
      const amount = parsed.value ?? 0;
      const currencyKey = `${definition.key}Currency`;
      const currency = String(input[currencyKey] || '').trim();
      if (definition.currencyRequired && !CURRENCIES.includes(currency)) {
        errors.push(`Choose a currency for ${definition.label.toLowerCase()}.`);
      } else if (amount > 0 && !CURRENCIES.includes(currency)) {
        errors.push(`Choose a currency for ${definition.label.toLowerCase()}.`);
      }
      return { ...definition, amount, currency };
    });

    if (errors.length) return { valid: false, errors, lines: [], total: null, perItem: null };
    const convertedLines = lines.map((line) => {
      const converted = line.amount === 0 && !line.currency
        ? 0
        : convertAmount(line.amount, line.currency, targetCurrency, manualRates);
      return { ...line, converted };
    });
    const missingRates = convertedLines
      .filter((line) => line.converted === null)
      .map((line) => ({ label: line.label, from: line.currency, to: targetCurrency }));
    const total = missingRates.length
      ? null
      : convertedLines.reduce((sum, line) => sum + line.converted, 0);
    const quantity = quantityResult.value;
    return {
      valid: true,
      errors: [],
      country,
      currency: targetCurrency,
      weightKg: weightResult.value,
      quantity,
      lines: convertedLines,
      missingRates,
      total,
      perItem: total === null ? null : total / quantity,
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
  const currencyOptions = (selected) => CURRENCIES.map((currency) =>
    `<option value="${currency}"${selected === currency ? ' selected' : ''}>${currency} — ${currencyNames[currency]}</option>`,
  ).join('');
  const countryOptions = (selected) => `<option value="">Choose a country</option>${listCountries().map(({ code, name }) =>
    `<option value="${code}"${selected === code ? ' selected' : ''}>${escapeHtml(name)}</option>`,
  ).join('')}`;
  const qCurrency = (id, label, value) => `
    <label class="qcv-field">${label}
      <select id="${id}" data-testid="select-${id}" aria-label="${label}" required>${currencyOptions(value)}</select>
    </label>`;
  const qAmount = (id, label, value = '', required = false, step = 'any') => `
    <label class="qcv-field">${label}${required ? ' (required)' : ''}
      <input id="${id}" data-testid="input-${id}" type="text" inputmode="decimal" autocomplete="off"
        placeholder="${id.toLowerCase().includes('weight') ? 'e.g. 1.25' : '0.00'}" value="${escapeHtml(value)}" ${required ? 'required aria-required="true"' : ''} />
    </label>`;

  const renderSettings = () => {
    const preferences = getPreferences();
    const rates = Object.entries(preferences.fxRates)
      .filter(([key, value]) => key.endsWith(`:${preferences.currency}`) && Number(value) > 0)
      .sort(([a], [b]) => a.localeCompare(b));
    const rateRows = rates.length
      ? rates.map(([key, value]) => {
        const source = key.split(':')[0];
        return `<div class="qcv-rate-row"><span>1 ${source} = ${escapeHtml(value)} ${preferences.currency} <small>manual rate</small></span>
          <button class="qbtn ghost" type="button" data-action="fx-remove" data-fx-key="${escapeHtml(key)}">Remove</button></div>`;
      }).join('')
      : '<p class="qcv-muted">No manual rates are set for this display currency.</p>';
    return `<div class="qeyebrow">PREFERENCES</div><h1>Settings</h1>
      <p>Set the currency used for converted display prices and your preferred delivery location.</p>
      <div class="qnotice" role="status">QC Vault has no sign-in or cloud account in this version. These preferences are saved in this browser for this guest device.</div>
      <section class="qpanel">
        <h2>Currency and delivery</h2>
        <div class="qcv-settings-grid">
          <label class="qcv-field">Preferred display currency
            <select id="settings-currency" data-testid="select-display-currency">${currencyOptions(preferences.currency)}</select>
          </label>
          <label class="qcv-field">Delivery destination country
            <select id="settings-country" data-testid="select-destination-country">${countryOptions(preferences.destinationCountry)}</select>
          </label>
          <label class="qcv-field">Region or state (optional)
            <input id="settings-region" data-testid="input-destination-region" type="text" value="${escapeHtml(preferences.region)}" autocomplete="address-level1" />
          </label>
          <label class="qcv-field">Postcode (optional)
            <input id="settings-postcode" data-testid="input-destination-postcode" type="text" value="${escapeHtml(preferences.postcode)}" autocomplete="postal-code" />
          </label>
          <label class="qcv-field">Currency for older catalogue prices (optional)
            <select id="settings-legacy-currency" data-testid="select-legacy-currency">
              <option value=""${preferences.legacyCurrency ? '' : ' selected'}>Leave unknown</option>${CURRENCIES.map((currency) => `<option value="${currency}"${preferences.legacyCurrency === currency ? ' selected' : ''}>${currency} — ${currencyNames[currency]}</option>`).join('')}
            </select>
          </label>
        </div>
        <p>Older products do not contain a source-currency field. Leave this unknown unless you know the currency those amounts use. This setting does not change stored product amounts.</p>
        <button class="qbtn primary" type="button" data-action="settings-save">Save preferences</button>
      </section>
      <section class="qpanel">
        <h2>Manual exchange rates</h2>
        <p>No live FX feed is connected. Add a rate you have verified; QC Vault will use it only for display conversions into ${preferences.currency}.</p>
        <div class="qcv-settings-grid">
          <label class="qcv-field">Source currency
            <select id="fx-source-currency" data-testid="select-fx-source">${CURRENCIES.filter((currency) => currency !== preferences.currency).map((currency) => `<option value="${currency}">${currency} — ${currencyNames[currency]}</option>`).join('')}</select>
          </label>
          <label class="qcv-field">Target units per source unit
            <input id="fx-rate-value" data-testid="input-fx-rate" type="text" inputmode="decimal" placeholder="Example: 0.79" autocomplete="off" />
          </label>
        </div>
        <p>Example: for GBP display, enter how many GBP equal 1 unit of the selected source currency.</p>
        <button class="qbtn" type="button" data-action="fx-save">Save manual rate</button>
        <div class="qcv-rate-list" aria-live="polite">${rateRows}</div>
      </section>
      <section class="qpanel">
        <h2>Local data controls</h2>
        <p>Catalogue imports, saved items, QC image references, outfits and watchlists remain in this browser.</p>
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
      country: preferences.destinationCountry,
      currency: preferences.currency,
      weightKg: '',
      subtotal: '',
      subtotalCurrency: preferences.currency,
      quantity: '1',
      internationalShipping: '',
      internationalShippingCurrency: preferences.currency,
      domesticShipping: '',
      domesticShippingCurrency: preferences.currency,
      serviceFee: '',
      serviceFeeCurrency: preferences.currency,
      insurance: '',
      insuranceCurrency: preferences.currency,
      customs: '',
      customsCurrency: preferences.currency,
      serviceName: '',
      manualQuoteId: '',
    };
    const state = { ...base, ...(saved && typeof saved === 'object' ? saved : {}) };
    if (!CURRENCIES.includes(state.currency)) state.currency = preferences.currency;
    if (!state.country) state.country = preferences.destinationCountry;
    return state;
  };
  const saveCalculation = (state) => storageWrite('shipping-calculation', state);
  const readShippingForm = () => {
    const state = {};
    const ids = [
      'country', 'currency', 'weightKg', 'subtotal', 'subtotalCurrency', 'quantity',
      'internationalShipping', 'internationalShippingCurrency', 'domesticShipping',
      'domesticShippingCurrency', 'serviceFee', 'serviceFeeCurrency', 'insurance',
      'insuranceCurrency', 'customs', 'customsCurrency', 'serviceName',
    ];
    ids.forEach((id) => {
      const element = document.getElementById(`ship-${id}`);
      if (element) state[id] = element.value;
    });
    return { ...defaultCalculation(), ...state };
  };
  const shippingQuotes = () => {
    const saved = storageRead('shipping-quotes', []);
    return Array.isArray(saved) ? saved : [];
  };
  const renderQuoteOptions = (selectedId) => {
    const quotes = shippingQuotes();
    if (!quotes.length) return '<option value="">No saved manual quotes</option>';
    return `<option value="">Choose a saved manual quote</option>${quotes.map((quote) => {
      const weight = quote.maxWeightKg ? ` · up to ${quote.maxWeightKg} kg` : '';
      const country = quote.country ? ` · ${escapeHtml(quote.country)}` : ' · any destination';
      return `<option value="${escapeHtml(quote.id)}"${selectedId === quote.id ? ' selected' : ''}>${escapeHtml(quote.name)}${country}${weight} — ${escapeHtml(formatCurrency(quote.cost, quote.currency))}</option>`;
    }).join('')}`;
  };
  const renderShipping = () => {
    const preferences = getPreferences();
    const state = defaultCalculation();
    const quotes = shippingQuotes();
    const quoteRows = quotes.length ? quotes.map((quote) => `
      <div class="qcv-rate-row">
        <span><b>${escapeHtml(quote.name)}</b> · ${quote.country ? escapeHtml(quote.country) : 'Any country'} · ${escapeHtml(formatCurrency(quote.cost, quote.currency))}
          ${quote.maxWeightKg ? ` · up to ${escapeHtml(quote.maxWeightKg)} kg` : ''}<small> User-entered quote; not independently verified.</small></span>
        <button type="button" class="qbtn ghost" data-action="quote-remove" data-quote-id="${escapeHtml(quote.id)}">Remove</button>
      </div>`).join('') : '<p class="qcv-muted">No manual quotes saved yet. Add a quote you received from a carrier or agent.</p>';
    const field = (id, label, value = '', required = false) => qAmount(`ship-${id}`, label, value, required);
    const currency = (id, label, value) => qCurrency(`ship-${id}`, label, value);
    return `<div class="qeyebrow">ESTIMATE TOOL</div><h1>Shipping calculator</h1>
      <p>Calculate a user-entered landed-cost estimate. QC Vault does not supply carrier quotes, delivery times, tax rates, or agent fees.</p>
      <div class="qnotice" role="status">Every rate below must come from a quote or value you enter. Taxes and import charges are not calculated by QC Vault; enter them only if you already have an estimate.</div>
      <p class="qcv-form-hint">Fields marked “required” must be completed before calculating.</p>
      <form id="qcv-shipping-form" novalidate>
        <section class="qpanel">
          <h2>Destination and parcel</h2>
          <div class="qcv-shipping-grid">
            <label class="qcv-field">Destination country
            <select id="ship-country" data-testid="select-shipping-country" required>${countryOptions(state.country)}</select>
            </label>
            ${currency('currency', 'Preferred calculation currency', state.currency)}
            ${field('weightKg', 'Parcel weight (kg)', state.weightKg, true)}
            ${field('quantity', 'Item quantity', state.quantity, true)}
          </div>
        </section>
        <section class="qpanel">
          <h2>Item subtotal</h2>
          <p>Enter the amount and currency shown by the product source. The stored source amount is not rewritten.</p>
          <div class="qcv-shipping-grid">
            ${field('subtotal', 'Item subtotal', state.subtotal, true)}
            ${currency('subtotalCurrency', 'Item subtotal currency', state.subtotalCurrency)}
          </div>
        </section>
        <section class="qpanel">
          <h2>Shipping and fees</h2>
          <div class="qcv-shipping-grid">
            ${field('internationalShipping', 'International shipping quote', state.internationalShipping, true)}
            ${currency('internationalShippingCurrency', 'International shipping currency', state.internationalShippingCurrency)}
            ${field('domesticShipping', 'Domestic / agent shipping (optional)', state.domesticShipping)}
            ${currency('domesticShippingCurrency', 'Domestic / agent shipping currency', state.domesticShippingCurrency)}
            ${field('serviceFee', 'Service / agent fee (optional)', state.serviceFee)}
            ${currency('serviceFeeCurrency', 'Service / agent fee currency', state.serviceFeeCurrency)}
            ${field('insurance', 'Insurance (optional)', state.insurance)}
            ${currency('insuranceCurrency', 'Insurance currency', state.insuranceCurrency)}
            ${field('customs', 'Customs / VAT / import charges (optional)', state.customs)}
            ${currency('customsCurrency', 'Customs / VAT / import currency', state.customsCurrency)}
            <label class="qcv-field">Carrier or agent service name (optional)
              <input id="ship-serviceName" data-testid="input-shipping-service-name" type="text" value="${escapeHtml(state.serviceName)}" placeholder="Name from your quote" />
            </label>
          </div>
          <p>Optional blank charge fields count as zero. Each non-zero amount needs its own source currency.</p>
        </section>
        <div class="qcv-shipping-actions">
          <button class="qbtn primary" type="button" data-action="shipping-calculate">Calculate estimate</button>
          <button class="qbtn" type="button" data-action="shipping-reset">Reset calculation</button>
        </div>
        <section class="qpanel qcv-result-panel" id="shipping-result" aria-live="polite">
          <h2>Estimate breakdown</h2>
          <p>Enter your amounts, then calculate. Your inputs are saved in this browser while you move between pages.</p>
        </section>
      </form>
      <section class="qpanel">
        <h2>Use a saved manual quote</h2>
        <p>Only quotes you enter are stored here. QC Vault does not verify prices or carrier availability.</p>
        <div class="qcv-shipping-actions">
          <label class="qcv-field qcv-quote-select">Saved quote
            <select id="ship-quote-choice" data-testid="select-saved-shipping-quote">${renderQuoteOptions(state.manualQuoteId)}</select>
          </label>
          <button class="qbtn" type="button" data-action="quote-use">Use selected quote</button>
        </div>
        <div class="qcv-rate-list">${quoteRows}</div>
      </section>
      <details class="qpanel qcv-quote-editor">
        <summary>Save a carrier or agent quote you already received</summary>
        <p>Enter the quoted amount. This does not fetch live rates or verify service terms.</p>
        <div class="qcv-shipping-grid">
          <label class="qcv-field">Quote or service name
            <input id="quote-name" type="text" placeholder="e.g. Carrier service name" />
          </label>
          <label class="qcv-field">Destination country (optional)
            <select id="quote-country">${countryOptions(state.country)}</select>
          </label>
          ${qAmount('ship-quote-max-weight', 'Maximum parcel weight (kg, optional)')}
          ${qAmount('ship-quote-cost', 'Quoted international shipping cost', '', true)}
          ${qCurrency('ship-quote-currency', 'Quote currency', state.currency || preferences.currency)}
        </div>
        <button class="qbtn" type="button" data-action="quote-save">Save manual quote</button>
      </details>`;
  };
  const renderResult = (container, state) => {
    const preferences = getPreferences();
    const result = calculateShipping(state, preferences.fxRates);
    container.dataset.calculated = 'true';
    if (!result.valid) {
      container.innerHTML = `<h2>Estimate breakdown</h2><div class="qnotice" role="alert"><b>Check these inputs:</b><ul>${result.errors.map((error) => `<li>${escapeHtml(error)}</li>`).join('')}</ul></div>`;
      return result;
    }
    const lineRows = result.lines.map((line) => {
      const source = line.currency
        ? formatCurrency(line.amount, line.currency)
        : `${line.amount.toFixed(2)} (currency not supplied)`;
      const converted = line.converted === null
        ? `<span class="qcv-unavailable">No manual FX rate: ${escapeHtml(line.currency)} → ${escapeHtml(result.currency)}</span>`
        : formatCurrency(line.converted, result.currency);
      const note = ['customs', 'insurance'].includes(line.key)
        ? '<small>User-entered only; not independently estimated.</small>'
        : '<small>User-entered amount.</small>';
      return `<div class="qcv-breakdown-row"><span>${escapeHtml(line.label)}${note}</span><b>${converted}</b><small>${escapeHtml(source)} source</small></div>`;
    }).join('');
    const totalBlock = result.total === null
      ? `<div class="qnotice" role="alert">A total in ${escapeHtml(result.currency)} is unavailable until you add the missing manual exchange rate(s) in Settings. No rates have been assumed.</div>`
      : `<div class="qcv-total-row"><span>Total landed cost estimate</span><b>${formatCurrency(result.total, result.currency)}</b></div>
         <div class="qcv-total-row qcv-per-item"><span>Estimated cost per item · ${result.quantity} item(s)</span><b>${formatCurrency(result.perItem, result.currency)}</b></div>`;
    container.innerHTML = `<h2>Estimate breakdown</h2>
      <p>Destination: ${escapeHtml(listCountries().find((country) => country.code === result.country)?.name || result.country)} · ${result.weightKg} kg · ${result.quantity} item(s) · ${escapeHtml(result.currency)}</p>
      <div class="qcv-breakdown">${lineRows}</div>
      ${totalBlock}
      <p class="qcv-estimate-disclaimer">Estimate based only on the values above. It excludes any unentered charges and is not a live carrier quote, tax calculation, delivery-time estimate, or guarantee.</p>`;
    return result;
  };
  const renderStoredCalculation = (state = defaultCalculation()) => {
    const result = document.getElementById('shipping-result');
    if (result && (state.weightKg || state.subtotal || state.internationalShipping)) {
      return renderResult(result, state);
    }
    return null;
  };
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
  const persistShippingForm = () => {
    const form = document.getElementById('qcv-shipping-form');
    if (!form) return;
    const state = readShippingForm();
    saveCalculation(state);
    const result = document.getElementById('shipping-result');
    if (result?.dataset.calculated === 'true') renderResult(result, state);
  };
  const prefillFromProduct = (product) => {
    if (!product) return;
    const state = defaultCalculation();
    const source = productSource(product);
    state.subtotal = String(source.amount);
    state.subtotalCurrency = source.currency;
    state.quantity = '1';
    state.manualQuoteId = '';
    saveCalculation(state);
  };
  const handleAction = (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (![
      'settings-save', 'fx-save', 'fx-remove', 'shipping-calculate', 'shipping-reset',
      'quote-save', 'quote-use', 'quote-remove',
    ].includes(action)) return;
    event.preventDefault();
    event.stopImmediatePropagation();

    if (action === 'settings-save') {
      const currency = document.getElementById('settings-currency')?.value;
      const country = document.getElementById('settings-country')?.value || '';
      if (!CURRENCIES.includes(currency)) {
        toast('Choose a supported display currency.');
        return;
      }
      const previous = getPreferences();
      const preferences = {
        ...previous,
        currency,
        destinationCountry: country,
        region: document.getElementById('settings-region')?.value.trim() || '',
        postcode: document.getElementById('settings-postcode')?.value.trim() || '',
        legacyCurrency: document.getElementById('settings-legacy-currency')?.value || '',
      };
      if (!storageWrite('preferences', preferences)) {
        toast('Could not save preferences. Browser storage may be full.');
        return;
      }
      const calculation = defaultCalculation();
      if (!calculation.country) calculation.country = country;
      calculation.currency = currency;
      ['subtotalCurrency', 'internationalShippingCurrency', 'domesticShippingCurrency', 'serviceFeeCurrency', 'insuranceCurrency', 'customsCurrency']
        .forEach((key) => {
          if (!calculation[key] || calculation[key] === previous.currency) calculation[key] = currency;
        });
      saveCalculation(calculation);
      renderSettingsPage();
      toast('Preferences saved on this device.');
      return;
    }
    if (action === 'fx-save') {
      const preferences = getPreferences();
      const selectedTarget = document.getElementById('settings-currency')?.value;
      if (selectedTarget && selectedTarget !== preferences.currency) {
        toast('Save your preferred display currency before adding a rate.');
        return;
      }
      const source = document.getElementById('fx-source-currency')?.value;
      const parsed = parseDecimal(document.getElementById('fx-rate-value')?.value, {
        required: true,
        label: 'Exchange rate',
      });
      if (parsed.error || parsed.value <= 0) {
        toast(parsed.error || 'Exchange rate must be greater than zero.');
        return;
      }
      if (!CURRENCIES.includes(source) || source === preferences.currency) {
        toast('Choose a valid source currency different from the display currency.');
        return;
      }
      preferences.fxRates[`${source}:${preferences.currency}`] = parsed.value;
      storageWrite('preferences', preferences);
      renderSettingsPage();
      toast('Manual exchange rate saved.');
      return;
    }
    if (action === 'fx-remove') {
      const preferences = getPreferences();
      delete preferences.fxRates[button.dataset.fxKey];
      storageWrite('preferences', preferences);
      renderSettingsPage();
      toast('Manual exchange rate removed.');
      return;
    }
    if (action === 'shipping-calculate') {
      const state = readShippingForm();
      saveCalculation(state);
      renderResult(document.getElementById('shipping-result'), state);
      return;
    }
    if (action === 'shipping-reset') {
      storageWrite('shipping-calculation', {});
      renderShipping();
      toast('Calculation reset.');
      return;
    }
    if (action === 'quote-save') {
      const name = document.getElementById('quote-name')?.value.trim();
      const country = document.getElementById('quote-country')?.value || '';
      const maxWeightRaw = document.getElementById('ship-quote-max-weight')?.value;
      const costRaw = document.getElementById('ship-quote-cost')?.value;
      const currency = document.getElementById('ship-quote-currency')?.value;
      const cost = parseDecimal(costRaw, { required: true, label: 'Quoted shipping cost' });
      const maxWeight = parseDecimal(maxWeightRaw, { label: 'Maximum parcel weight' });
      if (!name || cost.error || maxWeight.error || !CURRENCIES.includes(currency)) {
        toast(!name ? 'Add a name for this manual quote.' : cost.error || maxWeight.error || 'Choose a valid quote currency.');
        return;
      }
      if (String(maxWeightRaw || '').trim() && maxWeight.value <= 0) {
        toast('Maximum parcel weight must be greater than zero.');
        return;
      }
      const quote = {
        id: `quote-${Date.now()}`,
        name,
        country,
        maxWeightKg: maxWeight.value || '',
        cost: cost.value,
        currency,
      };
      const quotes = shippingQuotes();
      quotes.push(quote);
      if (!storageWrite('shipping-quotes', quotes)) {
        toast('Could not save quote. Browser storage may be full.');
        return;
      }
      const state = readShippingForm();
      state.manualQuoteId = quote.id;
      saveCalculation(state);
      renderShipping();
      renderStoredCalculation(state);
      toast('Manual quote saved on this device.');
      return;
    }
    if (action === 'quote-remove') {
      const remaining = shippingQuotes().filter((quote) => quote.id !== button.dataset.quoteId);
      storageWrite('shipping-quotes', remaining);
      const state = defaultCalculation();
      if (state.manualQuoteId === button.dataset.quoteId) state.manualQuoteId = '';
      saveCalculation(state);
      renderShipping();
      renderStoredCalculation(state);
      toast('Manual quote removed.');
      return;
    }
    if (action === 'quote-use') {
      const quoteId = document.getElementById('ship-quote-choice')?.value;
      const quote = shippingQuotes().find((item) => item.id === quoteId);
      if (!quote) {
        toast('Choose a saved manual quote first.');
        return;
      }
      const state = readShippingForm();
      const weight = parseDecimal(state.weightKg);
      if (quote.country && quote.country !== state.country) {
        toast('This quote is for a different destination country.');
        return;
      }
      if (quote.maxWeightKg && weight.value > Number(quote.maxWeightKg)) {
        toast(`This quote is limited to ${quote.maxWeightKg} kg.`);
        return;
      }
      state.internationalShipping = String(quote.cost);
      state.internationalShippingCurrency = quote.currency;
      state.serviceName = quote.name;
      state.manualQuoteId = quote.id;
      saveCalculation(state);
      renderShipping();
      renderStoredCalculation(state);
      toast('Saved manual quote applied.');
    }
  };
  const handleChange = (event) => {
    if (event.target.closest('#qcv-shipping-form')) persistShippingForm();
  };

  const api = {
    CURRENCIES,
    convertAmount,
    calculateShipping,
    formatCurrency,
    formatProductPrice,
    getPreferences,
    renderSettings,
    renderShipping,
    prefillFromProduct,
    getCalculation: () => storageRead('shipping-calculation', {}),
    getQuotes: shippingQuotes,
  };
  globalThis.QCVEnhancements = api;
  if (typeof document !== 'undefined') {
    document.dispatchEvent(new Event('qcv-enhancements-ready'));
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      const root = document.getElementById('qcv-functional');
      if (!root) return;
      root.addEventListener('click', handleAction, true);
      root.addEventListener('input', handleChange);
      root.addEventListener('change', handleChange);
      const pageHost = root.querySelector('#qpages');
      if (pageHost && !pageHost.querySelector('[data-page="shipping"]')) {
        pageHost.insertAdjacentHTML('beforeend', '<section class="qpage" data-page="shipping"></section>');
      }
      const mainNav = root.querySelector('#qnav');
      if (mainNav) {
        [['shipping', 'Shipping calculator'], ['settings', 'Settings']].forEach(([route, label]) => {
          if (mainNav.querySelector(`[data-route="${route}"]`)) return;
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.route = route;
          button.textContent = label;
          mainNav.append(button);
        });
      }
      const mobileNav = root.querySelector('.qmobile');
      if (mobileNav && !mobileNav.querySelector('[data-route="shipping"]')) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.route = 'shipping';
        button.innerHTML = '<b aria-hidden="true">↗</b>Ship';
        mobileNav.append(button);
      }
      const activateShipping = (pushHistory = true) => {
        const page = root.querySelector('[data-page="shipping"]');
        if (!page) return;
        page.innerHTML = renderShipping();
        root.querySelectorAll('.qpage').forEach((item) => item.classList.toggle('active', item === page));
        root.querySelector('#qhero').style.display = 'none';
        root.querySelector('#qnav').style.display = 'none';
        root.querySelectorAll('[data-route]').forEach((item) => { const on = item.dataset.route === 'shipping'; item.classList.toggle('active', on); if (on) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current'); });
        document.title = 'QC Vault — Shipping calculator';
        if (pushHistory && location.hash !== '#/shipping') {
          history.pushState({ qcv: 'shipping' }, '', `${location.pathname}#/shipping`);
        }
        renderStoredCalculation(defaultCalculation());
        window.scrollTo({ top: 0, behavior: 'instant' });
      };
      root.addEventListener('click', (event) => {
        const routeButton = event.target.closest('[data-route="shipping"]');
        if (routeButton) {
          event.preventDefault();
          event.stopImmediatePropagation();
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
        button.textContent = 'Open shipping calculator';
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
