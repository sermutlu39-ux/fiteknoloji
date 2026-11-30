(() => {
  'use strict';
  const filters = [...document.querySelectorAll('[data-filter]')];
  const products = [...document.querySelectorAll('[data-category]')];
  for (const button of filters) button.addEventListener('click', () => {
    let count = 0;
    for (const item of products) {
      item.hidden = button.dataset.filter !== 'all' && item.dataset.category !== button.dataset.filter;
      if (!item.hidden) count++;
    }
    for (const other of filters) {
      other.classList.toggle('selected', other === button);
      other.setAttribute('aria-pressed', String(other === button));
    }
    document.getElementById('filterStatus').textContent = count + ' yazılım gösteriliyor.';
  });
  const form = document.getElementById('softwareRequest');
  if (!form) return;
  const product = document.getElementById('softProduct');
  const requested = new URLSearchParams(location.search).get('urun');
  if ([...product.options].some(option => option.value === requested)) product.value = requested;
  const result = document.getElementById('softwareResult');
  const feedback = document.getElementById('softwareFeedback');
  const message = document.getElementById('softwareMessage');
  form.addEventListener('input', () => { result.hidden = true; feedback.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const value = key => String(data.get(key) || '').trim();
    for (const key of ['company', 'name', 'contact']) {
      if (!value(key)) { feedback.textContent = 'Firma, ad soyad ve iletişim alanlarını doldurun.'; form.elements.namedItem(key).focus(); return; }
    }
    const contact = value('contact');
    const validContact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || (/^[+()\s\d.-]+$/.test(contact) && contact.replace(/\D/g, '').length >= 10 && contact.replace(/\D/g, '').length <= 15);
    if (!validContact) { feedback.textContent = 'Ulaşabileceğimiz bir telefon numarası veya e-posta adresi yazın.'; form.elements.namedItem('contact').focus(); return; }
    message.value = ['Merhaba FI Teknoloji, yazılım demo ve teklif talebim var.', '', 'Yazılım: ' + value('product'), 'Firma: ' + value('company'), 'Ad soyad: ' + value('name'), 'İletişim: ' + contact, 'Şube sayısı: ' + value('branches'), 'Kullanıcı / terminal sayısı: ' + value('users'), 'İhtiyaç / mevcut program: ' + (value('note') || 'Görüşmede belirleyelim')].join('\n');
    document.getElementById('softwareWhatsApp').href = 'https://wa.me/905365733555?text=' + encodeURIComponent(message.value);
    document.getElementById('softwareEmail').href = 'mailto:info@fiteknoloji.com?subject=' + encodeURIComponent(value('product') + ' Demo ve Teklif Talebi') + '&body=' + encodeURIComponent(message.value);
    result.hidden = false;
    feedback.textContent = 'Talebiniz hazır. Henüz gönderilmedi; mesajı kontrol edip WhatsApp veya e-posta üzerinden iletin.';
    message.focus();
  });
  document.getElementById('softwareCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(message.value); feedback.textContent = 'Metin kopyalandı. Tercih ettiğiniz mesajlaşma veya e-posta uygulamasına yapıştırabilirsiniz.'; }
    catch { message.focus(); message.select(); feedback.textContent = 'Metin seçildi. Kopyalayıp info@fiteknoloji.com adresine iletebilirsiniz.'; }
  });
  document.getElementById('softwareFields').disabled = false;
})();
