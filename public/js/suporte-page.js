(() => {
  const form = document.getElementById('ticket-form');
  const statusEl = document.getElementById('ticket-status');
  const listEl = document.getElementById('tickets-list');

  async function loadTickets() {
    const res = await fetch('/api/tickets', { cache: 'no-store' });
    if (res.status === 401) {
      location.assign('/login.html?return_to=%2Fsuporte.html');
      return;
    }
    const data = await res.json();
    listEl.replaceChildren();
    if (!data.tickets.length) {
      listEl.textContent = 'Nenhum ticket aberto ainda.';
      return;
    }
    for (const t of data.tickets) {
      const card = document.createElement('div');
      card.style.cssText = 'padding:14px;border:1px solid rgba(255,255,255,0.12);border-radius:12px;background:rgba(255,255,255,0.03);display:grid;gap:4px;';
      const title = document.createElement('strong');
      title.textContent = `[${t.category}] ${t.subject} — ${t.status.toUpperCase()}`;
      const body = document.createElement('p');
      body.textContent = t.message;
      body.style.margin = '4px 0';
      const date = document.createElement('small');
      date.style.opacity = '0.7';
      date.textContent = new Date(t.created_at).toLocaleString('pt-BR');
      card.append(title, body, date);
      listEl.append(card);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.textContent = 'Enviando...';
    const payload = Object.fromEntries(new FormData(form));
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      form.reset();
      statusEl.textContent = 'Ticket enviado com sucesso!';
      loadTickets();
    } else {
      statusEl.textContent = data.error || 'Erro ao enviar ticket.';
    }
  });

  loadTickets();
})();
