-- Criação da tabela principal de viagens
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  destination text not null,
  country text not null,
  category text not null default 'Lazer',
  start_date date not null,
  end_date date not null,
  budget_brl numeric(10, 2),
  notes text,
  created_at timestamptz not null default now()
);

-- Ativar Row Level Security (RLS)
alter table public.trips enable row level security;

-- Políticas públicas de leitura (SELECT) e criação (INSERT)
create policy "Permitir leitura pública de viagens"
  on public.trips
  for select
  to anon, authenticated
  using (true);

create policy "Permitir cadastro público de viagens"
  on public.trips
  for insert
  to anon, authenticated
  with check (true);

-- 3 registros de exemplo para auxiliar viajantes
insert into public.trips (destination, country, category, start_date, end_date, budget_brl, notes)
values
  (
    'Florianópolis',
    'Brasil',
    'Praia & Natureza',
    '2027-01-10',
    '2027-01-17',
    3500.00,
    'Visitar a Lagoa da Conceição, Praia da Joaquina e fazer trilha na Lagoinha do Leste.'
  ),
  (
    'Lisboa',
    'Portugal',
    'Cultura & Gastronomia',
    '2027-03-05',
    '2027-03-14',
    12500.00,
    'Passeio de elétrico 28, Torre de Belém, bate-volta em Sintra e provar pastéis de nata.'
  ),
  (
    'Tóquio',
    'Japão',
    'Urbano & Tecnologia',
    '2027-05-01',
    '2027-05-12',
    22000.00,
    'Explorar Shibuya, Shinjuku, Templo Senso-ji em Asakusa e reservar JR Pass com antecedência.'
  );
