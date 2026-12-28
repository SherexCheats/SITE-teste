(() => {
  const profileEl = document.getElementById('account-profile');
  const ordersEl = document.getElementById('orders-list');
  const nickForm = document.getElementById('nickname-form');
  const nickInput = document.getElementById('nickname-input');
  const profileStatus = document.getElementById('profile-status');
  const logoutBtn = document.getElementById('btn-logout');

  async function loadAccount() {
    const res = await fetch('/api/account', { cache: 'no-store' });
    if (res.status === 401) {
      location.assign('/login.html?return_to=%2Fconta.html');
      return;
    }
    const data = await res.json();
    const p = data.profile;
    nickInput.value = p.nickname || '';
    profileEl.replaceChildren();

    const info = document.createElement('p');
    info.textContent = `E-mail: ${p.email} · Google vinculado: ${p.googleLinked ? 'Sim' : 'Não'} · Função: ${p.role}`;
    profileEl.append(info);
    if (p.role === 'admin') {
      const adminLink = document.createElement('a');
      adminLink.href = 'admin.html';
      adminLink.className = 'button primary small';
      adminLink.textContent = 'Abrir Painel Admin (Cadastrar Cheats)';
      adminLink.style.marginTop = '8px';
      profileEl.append(adminLink);
    }

    ordersEl.replaceChildren();
    if (!data.orders.length) {
      const empty = document.createElement('p');
      empty.textContent = 'Você ainda não possui pedidos. Visite a loja para adquirir uma licença.';
      const link = document.createElement('a');
      link.href = 'loja.html';
      link.className = 'button primary small';
      link.textContent = 'Ir para a loja';
      ordersEl.append(empty, link);
      return;
    }

    for (const o of data.orders) {
      const card = document.createElement('div');
      card.style.cssText = 'padding:14px;border:1px solid rgba(255,255,255,0.12);border-radius:12px;background:rgba(255,255,255,0.03);display:grid;gap:6px;';
      const title = document.createElement('strong');
      title.textContent = `${o.productName} (${o.plan}) — R$ ${o.amount.toFixed(2).replace('.', ',')}`;
      const meta = document.createElement('span');
      meta.style.cssText = 'font-size:0.9rem;opacity:0.8;';
      meta.textContent = `Status: ${o.state.toUpperCase()} · Expira em: ${new Date(o.expires).toLocaleString('pt-BR')}`;
      const keyRow = document.createElement('div');
      keyRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:4px;';
      const code = document.createElement('code');
      code.textContent = o.licenseKey;
      code.style.cssText = 'padding:6px 10px;border-radius:8px;background:rgba(166,138,203,0.16);font-family:monospace;';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'button secondary small';
      copyBtn.textContent = 'Copiar chave';
      copyBtn.onclick = async () => {
        await navigator.clipboard.writeText(o.licenseKey);
        copyBtn.textContent = 'Copiada!';
        setTimeout(() => { copyBtn.textContent = 'Copiar chave'; }, 1500);
      };
      keyRow.append(code, copyBtn);
      card.append(title, meta, keyRow);
      ordersEl.append(card);
    }
  }

  nickForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    profileStatus.textContent = 'Salvando...';
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: nickInput.value }),
    });
    const data = await res.json();
    profileStatus.textContent = res.ok ? 'Apelido atualizado.' : (data.error || 'Erro ao salvar.');
    if (res.ok) loadAccount();
  });

  logoutBtn.addEventListener('click', async () => {
    const res = await fetch('/api/identity/logout', { method: 'POST' });
    const data = await res.json();
    location.assign(data.next || '/login.html');
  });

  loadAccount().catch(() => {
    profileEl.textContent = 'Erro ao carregar dados da conta.';
  });
})();
