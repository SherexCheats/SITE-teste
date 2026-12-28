(() => {
  const params = new URLSearchParams(location.search);
  const sku = params.get('sku') || 'rob-run-cheat';
  const eyebrow = document.getElementById('prod-eyebrow');
  const nameEl = document.getElementById('prod-name');
  const descEl = document.getElementById('prod-desc');
  const featuresEl = document.getElementById('prod-features');
  const planSelect = document.getElementById('plan-select');
  const form = document.getElementById('checkout-form');
  const statusEl = document.getElementById('checkout-status');

  async function loadProduct() {
    const res = await fetch(`/api/products/${encodeURIComponent(sku)}`, { cache: 'no-store' });
    if (!res.ok) {
      eyebrow.textContent = 'CATÁLOGO';
      nameEl.textContent = 'Programa não encontrado';
      descEl.textContent = 'Verifique os programas disponíveis na loja.';
      form.style.display = 'none';
      return;
    }
    const p = await res.json();
    eyebrow.textContent = `${p.game.toUpperCase()} · ${p.status.toUpperCase()}`;
    nameEl.textContent = p.name;
    descEl.textContent = p.description;

    featuresEl.replaceChildren();
    for (const f of p.features) {
      const li = document.createElement('li');
      li.textContent = f;
      featuresEl.append(li);
    }

    planSelect.replaceChildren();
    for (const plan of p.plans) {
      const opt = document.createElement('option');
      opt.value = plan.id;
      opt.textContent = `${plan.label} — R$ ${(plan.priceCents / 100).toFixed(2).replace('.', ',')}`;
      planSelect.append(opt);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.textContent = 'Processando pedido...';
    const data = Object.fromEntries(new FormData(form));
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku, ...data }),
    });
    if (res.status === 401) {
      location.assign(`/login.html?return_to=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    const result = await res.json();
    if (res.ok) {
      statusEl.textContent = `Licença gerada: ${result.licenseKey}`;
      setTimeout(() => location.assign(result.next || '/conta.html'), 900);
    } else {
      statusEl.textContent = result.error || 'Erro no checkout.';
    }
  });

  loadProduct();
})();
