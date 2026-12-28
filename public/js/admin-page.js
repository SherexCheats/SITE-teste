(() => {
  const form = document.getElementById('product-form');
  const statusEl = document.getElementById('admin-status');
  const productsEl = document.getElementById('admin-products');
  const ordersEl = document.getElementById('admin-orders');

  async function loadOverview() {
    const res = await fetch('/api/admin/overview', { cache: 'no-store' });
    if (res.status === 401) {
      location.assign('/login.html?return_to=%2Fadmin.html');
      return;
    }
    if (res.status === 403) {
      productsEl.textContent = 'Acesso negado: sua conta não é administradora.';
      form.style.display = 'none';
      return;
    }
    const data = await res.json();

    productsEl.replaceChildren();
    for (const p of data.products) {
      const row = document.createElement('div');
      row.style.cssText = 'padding:12px;border:1px solid rgba(255,255,255,0.12);border-radius:10px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;';
      const info = document.createElement('div');
      info.innerHTML = `<strong></strong><br><small style="opacity:0.75;"></small>`;
      info.querySelector('strong').textContent = `${p.name} (${p.sku})`;
      info.querySelector('small').textContent = `${p.game} · ${p.category} · ${p.status} · R$ ${p.price.toFixed(2).replace('.', ',')}`;

      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:8px;';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'button secondary small';
      editBtn.textContent = 'Editar';
      editBtn.onclick = () => {
        form.elements.sku.value = p.sku;
        form.elements.name.value = p.name;
        form.elements.game.value = p.game;
        form.elements.category.value = p.category;
        form.elements.status.value = p.status;
        form.elements.image.value = p.image;
        form.elements.description.value = p.description || '';
        form.elements.features.value = (p.features || []).join('\n');
        if (p.plans?.[0]) form.elements.price1.value = (p.plans[0].priceCents / 100).toFixed(2);
        if (p.plans?.[1]) form.elements.price7.value = (p.plans[1].priceCents / 100).toFixed(2);
        if (p.plans?.[2]) form.elements.price30.value = (p.plans[2].priceCents / 100).toFixed(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'button secondary small';
      delBtn.textContent = 'Remover';
      delBtn.onclick = async () => {
        if (!confirm(`Remover ${p.name}?`)) return;
        await fetch(`/api/admin/products/${encodeURIComponent(p.sku)}`, { method: 'DELETE' });
        loadOverview();
      };

      actions.append(editBtn, delBtn);
      row.append(info, actions);
      productsEl.append(row);
    }

    ordersEl.replaceChildren();
    if (!data.orders.length) {
      ordersEl.textContent = 'Nenhum pedido realizado ainda.';
    } else {
      for (const o of data.orders) {
        const row = document.createElement('div');
        row.style.cssText = 'padding:10px;border:1px solid rgba(255,255,255,0.1);border-radius:8px;font-size:0.9rem;';
        row.textContent = `${o.email} · ${o.sku} (${o.plan}) · R$ ${(o.amount_cents / 100).toFixed(2).replace('.', ',')} · ${o.state.toUpperCase()} · ${o.license_key}`;
        ordersEl.append(row);
      }
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.textContent = 'Salvando...';
    const payload = Object.fromEntries(new FormData(form));
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      statusEl.textContent = `Salvo (${data.sku})! Já está visível na loja.`;
      loadOverview();
    } else {
      statusEl.textContent = data.error || 'Erro ao salvar.';
    }
  });

  loadOverview();
})();
