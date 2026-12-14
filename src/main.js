import { supabase } from './supabaseClient.js';

const tripsContainer = document.getElementById('trips-container');
const tripForm = document.getElementById('trip-form');
const submitBtn = document.getElementById('submit-btn');
const feedbackEl = document.getElementById('form-feedback');
const searchInput = document.getElementById('search-input');

const statTotalEl = document.getElementById('stat-total');
const statCountriesEl = document.getElementById('stat-countries');
const statBudgetEl = document.getElementById('stat-budget');

let allTrips = [];

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

function getDurationDays(startStr, endStr) {
  const start = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diff > 0 ? `${diff} dia${diff > 1 ? 's' : ''}` : '';
}

function formatCurrency(value) {
  if (value === null || value === undefined || value === '') return 'Não informado';
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

function updateStats(trips) {
  statTotalEl.textContent = String(trips.length);
  const countries = new Set(trips.map((t) => (t.country || '').trim().toLowerCase()).filter(Boolean));
  statCountriesEl.textContent = String(countries.size);
  const totalBudget = trips.reduce((acc, t) => acc + (Number(t.budget_brl) || 0), 0);
  statBudgetEl.textContent = totalBudget.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function renderTrips(trips) {
  if (!trips.length) {
    tripsContainer.innerHTML = `
      <div class="empty-state">
        Nenhuma viagem encontrada. Que tal cadastrar o próximo destino ao lado?
      </div>
    `;
    return;
  }

  tripsContainer.innerHTML = trips
    .map((trip) => {
      const duration = getDurationDays(trip.start_date, trip.end_date);
      return `
        <article class="trip-card">
          <div class="trip-card-top">
            <div>
              <h3 class="trip-title">${escapeHtml(trip.destination)}</h3>
              <p class="trip-country">${escapeHtml(trip.country)}</p>
            </div>
            <span class="trip-badge">${escapeHtml(trip.category || 'Lazer')}</span>
          </div>

          <div class="trip-meta">
            <span>📅 ${formatDate(trip.start_date)} até ${formatDate(trip.end_date)} ${duration ? `(${duration})` : ''}</span>
            <span class="trip-budget">💰 ${formatCurrency(trip.budget_brl)}</span>
          </div>

          ${trip.notes ? `<p class="trip-notes">${escapeHtml(trip.notes)}</p>` : ''}
        </article>
      `;
    })
    .join('');
}

function applySearchFilter() {
  const term = searchInput.value.trim().toLowerCase();
  if (!term) {
    renderTrips(allTrips);
    return;
  }
  const filtered = allTrips.filter(
    (t) =>
      (t.destination || '').toLowerCase().includes(term) ||
      (t.country || '').toLowerCase().includes(term) ||
      (t.category || '').toLowerCase().includes(term)
  );
  renderTrips(filtered);
}

async function loadTrips() {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .order('start_date', { ascending: true });

  if (error) {
    console.error('Erro ao carregar viagens:', error);
    tripsContainer.innerHTML = `
      <div class="empty-state">
        Não foi possível carregar as viagens: ${escapeHtml(error.message)}
      </div>
    `;
    return;
  }

  allTrips = data || [];
  updateStats(allTrips);
  applySearchFilter();
}

tripForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  feedbackEl.textContent = '';
  feedbackEl.className = 'feedback';

  const formData = new FormData(tripForm);
  const destination = formData.get('destination').toString().trim();
  const country = formData.get('country').toString().trim();
  const category = formData.get('category').toString().trim() || 'Lazer';
  const start_date = formData.get('start_date').toString();
  const end_date = formData.get('end_date').toString();
  const budgetRaw = formData.get('budget_brl').toString().trim();
  const notes = formData.get('notes').toString().trim();

  if (end_date < start_date) {
    feedbackEl.textContent = 'A data de volta não pode ser anterior à data de ida.';
    feedbackEl.classList.add('error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Salvando...';

  const payload = {
    destination,
    country,
    category,
    start_date,
    end_date,
    budget_brl: budgetRaw ? Number(budgetRaw) : null,
    notes: notes || null
  };

  const { error } = await supabase.from('trips').insert([payload]);

  submitBtn.disabled = false;
  submitBtn.textContent = 'Salvar viagem';

  if (error) {
    console.error('Erro ao salvar viagem:', error);
    feedbackEl.textContent = `Erro ao salvar: ${error.message}`;
    feedbackEl.classList.add('error');
    return;
  }

  tripForm.reset();
  feedbackEl.textContent = 'Viagem cadastrada com sucesso!';
  feedbackEl.classList.add('success');
  await loadTrips();
});

searchInput.addEventListener('input', applySearchFilter);

loadTrips();
