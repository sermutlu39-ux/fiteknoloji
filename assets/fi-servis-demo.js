(function () {
  'use strict';

  const KEY = 'fi-servis-demo-v1';
  const STATUSES = ['Yeni', 'Planlandı', 'İşlemde', 'Tamamlandı'];
  const PRIORITIES = ['Normal', 'Yüksek', 'Acil'];
  const MAX_JOBS = 300;
  const MAX_FILE_BYTES = 2 * 1024 * 1024;
  const MAX_PARTS = 100;
  const MAX_HISTORY = 100;
  const $ = (id) => document.getElementById(id);
  const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
  const shortDate = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
  const dateTime = new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  function day(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function ago(hours) { return new Date(Date.now() - hours * 3600000).toISOString(); }
  function normal(value) { return value.trim().toLocaleLowerCase('tr-TR'); }
  function dateFromDay(value) { return new Date(`${value}T12:00:00`); }
  function cents(value) { return Math.round(value * 100); }
  function partTotal(parts) { return parts.reduce((sum, p) => sum + Math.round(cents(p.quantity) * cents(p.unitCost) / 100), 0) / 100; }
  function nextId(jobs) {
    const used = new Set(jobs.map((job) => job.id));
    let number = Math.max(1000, ...jobs.map((job) => Number(job.id.slice(3)))) + 1;
    if (number > 99999999) number = 1001;
    while (used.has(`FI-${number}`)) number++;
    return `FI-${number}`;
  }

  function sampleData() {
    const specs = [
      ['FI-1006', 'Örnek Market', 'Dikey soğutucu', 'DEMO-SG-024', 'Dolap ayar sıcaklığına ulaşmıyor.', 'Demo Teknisyen 1', 'Yüksek', 'İşlemde', 0, 5, [{ name: 'Fan motoru', quantity: 1, unitCost: 850 }]],
      ['FI-1005', 'Demo Kafe', 'Buz makinesi', 'DEMO-BM-011', 'Buz üretim kapasitesi düşük; kontrol talebi.', 'Demo Teknisyen 2', 'Normal', 'Planlandı', 1, 8, []],
      ['FI-1004', 'Deneme Pastane', 'Pasta teşhir dolabı', 'DEMO-PT-018', 'Aydınlatma aralıklı olarak sönüyor.', '', 'Normal', 'Yeni', 2, 12, []],
      ['FI-1003', 'Örnek Mutfak', 'Hazırlık tezgâhı', 'DEMO-HT-032', 'Kapı contası değişimi ve genel bakım.', 'Demo Teknisyen 1', 'Normal', 'Tamamlandı', -1, 30, [{ name: 'Kapı contası', quantity: 2, unitCost: 320 }, { name: 'Temizlik malzemesi', quantity: 1, unitCost: 90 }]],
      ['FI-1002', 'Demo Lokanta', 'Derin dondurucu', 'DEMO-DD-009', 'Kontrol ekranında sıcaklık uyarısı görülüyor.', 'Demo Teknisyen 2', 'Acil', 'Planlandı', -1, 28, []],
      ['FI-1001', 'Örnek Market', 'Dikey soğutucu', 'DEMO-SG-024', 'Periyodik bakım ve kondenser temizliği.', 'Demo Teknisyen 1', 'Normal', 'Tamamlandı', -15, 360, [{ name: 'Bakım sarf malzemesi', quantity: 1, unitCost: 180 }]],
    ];
    return { app: 'fi-servis-demo', version: 1, jobs: specs.map(([id, customer, device, serial, issue, technician, priority, status, offset, hours, parts]) => {
      const createdAt = ago(hours + 2);
      const updatedAt = ago(hours);
      const history = [{ at: createdAt, text: 'Örnek iş emri oluşturuldu.' }];
      if (status !== 'Yeni') history.push({ at: updatedAt, text: `Durum: ${status}. ${technician} atandı.` });
      if (id === 'FI-1006') history.push({ at: ago(1), text: 'Fan kontrol edildi. Değişim için parça kaydı eklendi.' });
      return { id, customer, device, serial, issue, technician, priority, status, dueDate: day(offset), parts, createdAt, updatedAt, history };
    }) };
  }

  function validString(value, min, max, multiline = false) {
    return typeof value === 'string' && value.trim().length >= min && value.length <= max && !(multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/ : /[\u0000-\u001f]/).test(value);
  }

  function validNumber(value, min, max) {
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max && Math.abs(value * 100 - Math.round(value * 100)) < 0.00001;
  }

  function validDate(value) {
    if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$|^2100-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }

  function validTimestamp(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
  }

  function validateData(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || input.app !== 'fi-servis-demo' || input.version !== 1 || !Array.isArray(input.jobs) || input.jobs.length > MAX_JOBS) throw new Error('Geçerli bir FI Servis demo yedeği seçin (sürüm 1, en fazla 300 kayıt).');
    const ids = new Set();
    const jobs = input.jobs.map((job) => {
      if (!job || typeof job !== 'object' || Array.isArray(job) || typeof job.id !== 'string' || !/^FI-\d{4,8}$/.test(job.id) || ids.has(job.id)) throw new Error('Yedekte geçersiz veya tekrarlanan iş emri numarası var.');
      ids.add(job.id);
      if (!validString(job.customer, 2, 120) || !validString(job.device, 2, 120) || !validString(job.serial, 2, 80) || !validString(job.issue, 3, 1200, true) || !validString(job.technician, 0, 80) || !STATUSES.includes(job.status) || !PRIORITIES.includes(job.priority) || !validDate(job.dueDate) || !validTimestamp(job.createdAt) || !validTimestamp(job.updatedAt)) throw new Error(`${job.id}: İş emri alanları veya tarihleri geçersiz.`);
      if (!Array.isArray(job.parts) || job.parts.length > MAX_PARTS) throw new Error(`${job.id}: Parça listesi geçersiz (en fazla 100 parça).`);
      const parts = job.parts.map((part) => {
        if (!part || !validString(part.name, 1, 120) || !validNumber(part.quantity, 0.01, 10000) || !validNumber(part.unitCost, 0, 10000000)) throw new Error(`${job.id}: Parça adı, adedi veya birim maliyeti geçersiz.`);
        return { name: part.name.trim(), quantity: part.quantity, unitCost: part.unitCost };
      });
      if (!Array.isArray(job.history) || job.history.length > MAX_HISTORY) throw new Error(`${job.id}: Geçmiş listesi geçersiz.`);
      const history = job.history.map((event) => {
        if (!event || !validTimestamp(event.at) || !validString(event.text, 1, 2000, true)) throw new Error(`${job.id}: Servis geçmişinde geçersiz kayıt var.`);
        return { at: event.at, text: event.text.trim() };
      });
      return { id: job.id, customer: job.customer.trim(), device: job.device.trim(), serial: job.serial.trim(), issue: job.issue.trim(), technician: job.technician.trim(), priority: job.priority, status: job.status, dueDate: job.dueDate, parts, createdAt: job.createdAt, updatedAt: job.updatedAt, history };
    });
    const result = { app: 'fi-servis-demo', version: 1, jobs };
    if (new TextEncoder().encode(JSON.stringify(result)).length > MAX_FILE_BYTES) throw new Error('Demo veri boyutu 2 MB sınırını aşıyor. Daha küçük bir yedek kullanın.');
    return result;
  }

  // Export pure helpers for the local validation checks without requiring a browser.
  if (typeof module !== 'undefined' && module.exports && typeof document === 'undefined') {
    module.exports = { validateData, sampleData, partTotal, nextId, validDate, validTimestamp };
    return;
  }

  let data;
  let editingId = null;
  let partSequence = 0;
  let toastTimer;
  let confirmAction = null;
  let importBusy = false;

  function el(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function warning(message) { $('storage-warning').textContent = message; $('storage-warning').hidden = false; }
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 5000);
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      $('storage-warning').hidden = true;
      return true;
    } catch (_) {
      warning('Tarayıcı depolaması kullanılamıyor veya dolu. Değişiklikler yalnızca açık sayfada tutuluyor. Kaybetmemek için “Yedek indir” ile kaydedin.');
      return false;
    }
  }

  function load() {
    let raw;
    try { raw = localStorage.getItem(KEY); }
    catch (_) { data = sampleData(); warning('Tarayıcı depolamasına erişilemiyor. Demo açık sayfada çalışır; değişiklikleri korumak için yedek indirin.'); return; }
    if (!raw) { data = sampleData(); save(); return; }
    try {
      if (new TextEncoder().encode(raw).length > MAX_FILE_BYTES) throw new Error('Boyut sınırı');
      data = validateData(JSON.parse(raw));
    } catch (_) {
      data = sampleData();
      warning('Bu tarayıcıdaki demo kaydı okunamadı. Örnek veriler açıldı. Geçerli bir yedeği yükleyebilir veya yeni demo kaydını kullanabilirsiniz.');
    }
  }

  function resetFilters() { $('search').value = ''; $('status-filter').value = ''; $('technician-filter').value = ''; render(); }

  function render() {
    const selectedTech = $('technician-filter').value;
    const technicians = [...new Set(data.jobs.map((j) => j.technician).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
    const techFilter = $('technician-filter');
    techFilter.replaceChildren(new Option('Tüm teknisyenler', ''));
    if (data.jobs.some((j) => !j.technician)) techFilter.append(new Option('Henüz atanmadı', '__unassigned__'));
    technicians.forEach((name) => techFilter.append(new Option(name, name)));
    if ([...techFilter.options].some((o) => o.value === selectedTech)) techFilter.value = selectedTech;
    const datalist = $('technicians');
    datalist.replaceChildren();
    [...new Set(['Demo Teknisyen 1', 'Demo Teknisyen 2', ...technicians])].forEach((name) => { const option = el('option'); option.value = name; datalist.append(option); });

    const statusFilter = $('status-filter').value;
    const stats = $('stats');
    stats.replaceChildren();
    const statSymbols = ['＋', '▦', '↻', '✓'];
    const captions = ['İlk değerlendirmeyi bekliyor', 'Ekip planına alındı', 'Servis çalışması sürüyor', 'İşlem kapatıldı'];
    STATUSES.forEach((status, index) => {
      const count = data.jobs.filter((j) => j.status === status).length;
      const card = el('button', `stat${statusFilter === status ? ' active' : ''}`);
      card.type = 'button';
      card.setAttribute('aria-pressed', statusFilter === status ? 'true' : 'false');
      card.setAttribute('aria-label', `${status}: ${count} iş emri. Bu duruma göre filtrele.`);
      const top = el('span', 'stat-top'); top.append(el('span', '', status), el('span', 'stat-symbol', statSymbols[index]));
      card.append(top, el('span', 'stat-number', String(count).padStart(2, '0')), el('span', 'stat-caption', captions[index]));
      card.addEventListener('click', () => { $('status-filter').value = statusFilter === status ? '' : status; render(); $('stats').children[index]?.focus(); });
      stats.append(card);
    });

    const query = normal($('search').value);
    const technician = techFilter.value;
    const rows = data.jobs.filter((job) => (!statusFilter || job.status === statusFilter) && (!technician || (technician === '__unassigned__' ? !job.technician : job.technician === technician)) && (!query || normal([job.id, job.customer, job.device, job.serial, job.issue, job.technician].join(' ')).includes(query))).sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    $('result-count').textContent = `${rows.length} kayıt gösteriliyor · Toplam ${data.jobs.length} iş emri`;
    $('clear-filters').hidden = !(query || statusFilter || technician);
    $('empty-state').hidden = rows.length > 0;
    const body = $('jobs-body'); body.replaceChildren();
    rows.forEach((job) => {
      const tr = el('tr');
      const identity = el('td'); identity.append(el('span', 'job-id', job.id), el('div', 'customer-name', job.customer));
      const device = el('td'); device.append(el('div', 'device-name', job.device), el('span', 'serial', job.serial));
      const techCell = el('td');
      const tech = el('span', 'tech');
      const initials = job.technician ? job.technician.split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toLocaleUpperCase('tr-TR') : '—';
      tech.append(el('span', 'avatar', initials), el('span', '', job.technician || 'Henüz atanmadı')); techCell.append(tech);
      const overdue = job.status !== 'Tamamlandı' && job.dueDate < day();
      const due = el('td'); due.append(el('span', `date${overdue ? ' overdue' : ''}`, shortDate.format(dateFromDay(job.dueDate))));
      due.append(el('span', `priority${job.priority === 'Acil' ? ' urgent' : job.priority === 'Yüksek' ? ' high' : ''}`, `${overdue ? 'Gecikmiş · ' : ''}${job.priority} öncelik`));
      const statusCell = el('td'); statusCell.append(el('span', `status ${['new', 'planned', 'progress', 'done'][STATUSES.indexOf(job.status)]}`, job.status));
      const actionCell = el('td'); const detail = el('button', 'detail-button', 'Detay →'); detail.type = 'button'; detail.setAttribute('aria-label', `${job.id} · ${job.customer} iş emrini aç`); detail.addEventListener('click', () => openJob(job.id)); actionCell.append(detail);
      tr.append(identity, device, techCell, due, statusCell, actionCell); body.append(tr);
    });
  }

  function updateHistory() {
    const list = $('history-list'); list.replaceChildren();
    const customer = normal($('job-customer').value);
    const serial = normal($('job-serial').value);
    const events = data.jobs.filter((job) => normal(job.customer) === customer && normal(job.serial) === serial).flatMap((job) => job.history.map((event) => ({ ...event, jobId: job.id }))).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    $('history-count').textContent = events.length ? `${events.length} işlem` : '';
    if (!events.length) { list.append(el('p', 'history-empty', 'Bu cihaz için henüz servis geçmişi yok. İş emrini kaydettiğinizde ilk kayıt burada görünür.')); return; }
    events.slice(0, 100).forEach((event) => {
      const item = el('article', 'history-entry');
      const time = el('time', '', dateTime.format(new Date(event.at))); time.dateTime = event.at;
      item.append(el('span', 'history-job', event.jobId), el('p', '', event.text), time); list.append(item);
    });
    if (events.length > 100) list.append(el('p', 'small muted', 'En son 100 işlem gösteriliyor. Tüm kayıtlar demo yedeğine dahil edilir.'));
  }

  function addPart(part = { name: '', quantity: 1, unitCost: 0 }) {
    if ($('parts-list').children.length >= MAX_PARTS) { toast('Bir iş emrine en fazla 100 parça eklenebilir.'); return; }
    partSequence++;
    const row = el('div', 'part-row');
    const config = [
      ['Parça adı', 'name', 'text', part.name],
      ['Adet', 'quantity', 'number', part.quantity],
      ['Birim ₺', 'unitCost', 'number', part.unitCost],
    ];
    config.forEach(([labelText, name, type, value]) => {
      const label = el('label', '', labelText);
      const input = el('input'); input.type = type; input.value = String(value); input.dataset.field = name; input.required = true; input.id = `part-${partSequence}-${name}`;
      if (type === 'text') { input.maxLength = 120; input.placeholder = 'Örnek parça'; }
      else { input.min = name === 'quantity' ? '0.01' : '0'; input.max = name === 'quantity' ? '10000' : '10000000'; input.step = '0.01'; input.inputMode = 'decimal'; }
      input.addEventListener('input', updatePartsTotal);
      label.append(input); row.append(label);
    });
    const remove = el('button', 'icon-button', '×'); remove.type = 'button'; remove.setAttribute('aria-label', 'Bu parçayı kaldır'); remove.addEventListener('click', () => { row.remove(); updatePartsTotal(); $('add-part').focus(); }); row.append(remove);
    $('parts-list').append(row); updatePartsTotal();
  }

  function partsFromForm() {
    return [...$('parts-list').children].map((row) => ({ name: row.querySelector('[data-field="name"]').value.trim(), quantity: Number(row.querySelector('[data-field="quantity"]').value), unitCost: Number(row.querySelector('[data-field="unitCost"]').value) }));
  }

  function updatePartsTotal() {
    const parts = partsFromForm();
    const valid = parts.every((p) => validNumber(p.quantity, .01, 10000) && validNumber(p.unitCost, 0, 10000000));
    $('parts-total').textContent = valid ? money.format(partTotal(parts)) : 'Tutarları kontrol edin';
    $('no-parts').hidden = parts.length > 0;
    $('add-part').disabled = parts.length >= MAX_PARTS;
  }

  function openJob(id = null) {
    if (!id && data.jobs.length >= MAX_JOBS) { toast('Demo en fazla 300 iş emri tutar. Yedek alıp örnek verileri sıfırlayabilirsiniz.'); return; }
    editingId = id;
    const job = id ? data.jobs.find((j) => j.id === id) : null;
    $('job-form').reset();
    $('dialog-kicker').textContent = job ? `${job.id} · İŞ EMRİ` : 'YENİ KAYIT';
    $('dialog-title').textContent = job ? 'İş emrini düzenle' : 'Yeni iş emri';
    $('save-job').textContent = job ? 'Değişiklikleri kaydet' : 'İş emrini kaydet';
    $('job-customer').value = job?.customer || '';
    $('job-device').value = job?.device || '';
    $('job-serial').value = job?.serial || '';
    $('job-issue').value = job?.issue || '';
    $('job-technician').value = job?.technician || '';
    $('job-date').value = job?.dueDate || day();
    $('job-priority').value = job?.priority || 'Normal';
    $('job-status').value = job?.status || 'Yeni';
    $('job-note').value = '';
    $('form-error').hidden = true;
    $('parts-list').replaceChildren();
    (job?.parts || []).forEach(addPart);
    updatePartsTotal(); updateHistory();
    $('job-dialog').showModal();
    $('job-dialog').scrollTop = 0;
    $('job-customer').focus();
  }

  function saveJob(event) {
    event.preventDefault();
    if (!$('job-form').reportValidity()) return;
    const existing = editingId ? data.jobs.find((j) => j.id === editingId) : null;
    const at = new Date().toISOString();
    const job = {
      id: existing?.id || nextId(data.jobs),
      customer: $('job-customer').value.trim(),
      device: $('job-device').value.trim(),
      serial: $('job-serial').value.trim(),
      issue: $('job-issue').value.trim(),
      technician: $('job-technician').value.trim(),
      dueDate: $('job-date').value,
      priority: $('job-priority').value,
      status: $('job-status').value,
      parts: partsFromForm(),
      createdAt: existing?.createdAt || at,
      updatedAt: at,
      history: existing ? existing.history.slice() : [],
    };
    const changes = [];
    if (!existing) changes.push('İş emri oluşturuldu.');
    else {
      if (existing.status !== job.status) changes.push(`Durum: ${existing.status} → ${job.status}.`);
      if (existing.technician !== job.technician) changes.push(`Teknisyen: ${job.technician || 'Henüz atanmadı'}.`);
      if (existing.dueDate !== job.dueDate) changes.push(`Planlanan tarih: ${shortDate.format(dateFromDay(job.dueDate))}.`);
      if (JSON.stringify(existing.parts) !== JSON.stringify(job.parts)) changes.push('Parça listesi güncellendi.');
      if (['customer', 'device', 'serial', 'issue', 'priority'].some((field) => existing[field] !== job[field])) changes.push('İş emri bilgileri güncellendi.');
    }
    const note = $('job-note').value.trim();
    if (note) changes.push(`Not: ${note}`);
    if (!changes.length) { $('job-dialog').close(); toast('Değişiklik yapılmadı.'); return; }
    job.history.push({ at, text: changes.join(' ') });
    // Keep the demo bounded. The UI and export clearly describe this limit.
    job.history = job.history.slice(-MAX_HISTORY);
    try {
      const candidateJobs = existing ? data.jobs.map((item) => item.id === existing.id ? job : item) : [...data.jobs, job];
      data = validateData({ app: 'fi-servis-demo', version: 1, jobs: candidateJobs });
    } catch (error) { $('form-error').textContent = error.message; $('form-error').hidden = false; return; }
    const durable = save();
    $('job-dialog').close();
    // Show the saved item even if the previous filters would hide it.
    resetFilters();
    toast(`${job.id} ${existing ? 'güncellendi' : 'oluşturuldu'}.${durable ? '' : ' Kalıcı kayıt yapılamadı; yedek indirin.'}`);
  }

  function confirm(title, message, action, acceptText = 'Onayla') {
    confirmAction = action;
    $('confirm-title').textContent = title;
    $('confirm-message').textContent = message;
    $('confirm-accept').textContent = acceptText;
    $('confirm-dialog').showModal();
    $('confirm-cancel').focus();
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = el('a'); link.href = url; link.download = `FI-Servis-Demo-Yedek-${day()}.json`; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Demo yedeği indirilmeye hazırlandı.');
  }

  async function importFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file || importBusy) return;
    if (file.size > MAX_FILE_BYTES) { toast('Yedek dosyası en fazla 2 MB olabilir.'); return; }
    importBusy = true;
    $('import-data').disabled = true;
    try {
      const incoming = validateData(JSON.parse(await file.text()));
      confirm('Demo yedeği yüklensin mi?', `${incoming.jobs.length} iş emri yüklenecek. Bu tarayıcıdaki mevcut demo kayıtlarının tamamı değiştirilecek. Mevcut kayıtlarınızı korumak için önce yedek indirin.`, () => {
        data = incoming;
        const durable = save(); resetFilters(); toast(`${incoming.jobs.length} iş emri yüklendi.${durable ? '' : ' Kalıcı kayıt yapılamadı; yedek indirin.'}`);
      }, 'Yedeği yükle');
    } catch (error) { toast(error instanceof SyntaxError ? 'Dosya geçerli JSON içermiyor. FI Servis’ten indirilmiş bir demo yedeği seçin.' : (error.message || 'Dosya okunamadı.')); }
    finally { importBusy = false; $('import-data').disabled = false; }
  }

  $('new-job').addEventListener('click', () => openJob());
  $('job-form').addEventListener('submit', saveJob);
  $('close-dialog').addEventListener('click', () => $('job-dialog').close());
  $('cancel-dialog').addEventListener('click', () => $('job-dialog').close());
  $('job-dialog').addEventListener('close', () => { editingId = null; });
  $('job-customer').addEventListener('input', updateHistory);
  $('job-serial').addEventListener('input', updateHistory);
  $('add-part').addEventListener('click', () => { addPart(); $('parts-list').lastElementChild?.querySelector('input').focus(); });
  $('search').addEventListener('input', render);
  $('status-filter').addEventListener('change', render);
  $('technician-filter').addEventListener('change', render);
  $('clear-filters').addEventListener('click', resetFilters);
  $('empty-clear').addEventListener('click', resetFilters);
  $('export-data').addEventListener('click', exportData);
  $('import-data').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', importFile);
  $('reset-demo').addEventListener('click', () => confirm('Örnek verilere dönülsün mü?', 'Eklediğiniz ve değiştirdiğiniz tüm demo iş emirleri kaldırılacak. Başlangıçtaki altı örnek iş emri yeniden oluşturulacak. Devam etmeden önce yedek indirebilirsiniz.', () => {
    data = sampleData(); const durable = save(); resetFilters(); toast(`Örnek veriler yenilendi.${durable ? '' : ' Tarayıcı kalıcı kaydı kullanılamıyor.'}`);
  }, 'Örnek verileri sıfırla'));
  $('confirm-cancel').addEventListener('click', () => { confirmAction = null; $('confirm-dialog').close(); });
  $('confirm-dialog').addEventListener('cancel', () => { confirmAction = null; });
  $('confirm-accept').addEventListener('click', () => { const action = confirmAction; confirmAction = null; $('confirm-dialog').close(); if (action) action(); });

  load();
  render();
})();
