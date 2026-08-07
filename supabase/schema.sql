-- Create duress_events table for silently logging duress PIN triggers
create table if not exists duress_events (
  id uuid primary key default gen_random_uuid(),
  triggered_at timestamptz not null default now(),
  ip_address text,
  user_agent text,
  session_id text,
  location text,
  status text not null default 'new' check (status in ('new','acknowledged','resolved')),
  notes text,
  transaction_amount numeric,
  transaction_recipient text,
  transaction_id text,
  email_sent boolean default false,
  severity text default 'STANDARD' check (severity in ('STANDARD', 'HIGH'))
);

-- Alter script for existing duress_events table
alter table duress_events
  add column if not exists transaction_amount numeric,
  add column if not exists transaction_recipient text,
  add column if not exists transaction_id text,
  add column if not exists email_sent boolean default false,
  add column if not exists severity text default 'STANDARD';

-- Create accounts table for real balance ledger
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'user_demo_4821',
  account_number text not null default '4821',
  balance numeric not null default 184520.00,
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Alter script for existing accounts table
alter table accounts
  add column if not exists currency text default 'INR',
  add column if not exists updated_at timestamptz default now();

-- Create transactions table for real atomic ledger
create table if not exists transactions (
  id text primary key,
  account_id uuid references accounts(id) on delete cascade,
  amount numeric not null,
  type text not null default 'transfer',
  description text,
  recipient text not null,
  reference_id text,
  status text not null default 'completed' check (status in ('completed', 'failed')),
  balance_after numeric not null,
  created_at timestamptz not null default now(),
  is_duress boolean default false,
  duress_severity text default 'STANDARD'
);

-- Alter script for existing transactions table
alter table transactions
  add column if not exists description text,
  add column if not exists reference_id text,
  add column if not exists is_duress boolean default false,
  add column if not exists duress_severity text default 'STANDARD';

-- Enable RLS on all tables
alter table duress_events enable row level security;
alter table accounts enable row level security;
alter table transactions enable row level security;

-- RLS policies: Public access denied (only Service Role Key / server side allowed)
drop policy if exists "Deny all public access" on duress_events;
create policy "Deny all public access" on duress_events for all using (false);

drop policy if exists "Deny all public access" on accounts;
create policy "Deny all public access" on accounts for all using (false);

drop policy if exists "Deny all public access" on transactions;
create policy "Deny all public access" on transactions for all using (false);
