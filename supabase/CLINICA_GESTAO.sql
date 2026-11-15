-- Sistema de gestão da Clínica Vital (gestao.html). Rodar DEPOIS do CLINICA_AGENDA.sql. Pode rodar de novo.
-- Agenda única: os pedidos do site e as consultas marcadas pela recepção ficam na mesma tabela,
-- então um horário marcado na gestão também aparece ocupado no site.

alter table public.clinica_agendamentos add column if not exists duracao int not null default 30 check (duracao between 5 and 480);
alter table public.clinica_agendamentos add column if not exists origem text not null default 'site' check (origem in ('site', 'recepcao'));
alter table public.clinica_agendamentos add column if not exists paciente_id uuid;
alter table public.clinica_agendamentos add column if not exists observacao text not null default '' check (char_length(observacao) <= 500);
-- status: atendido e faltou entram para a recepção fechar o dia
alter table public.clinica_agendamentos drop constraint if exists clinica_agendamentos_status_check;
alter table public.clinica_agendamentos add constraint clinica_agendamentos_status_check check (status in ('pendente', 'confirmado', 'presenca', 'atendido', 'faltou', 'cancelado'));
-- consulta marcada pela recepção: o consentimento é registrado no atendimento
alter table public.clinica_agendamentos drop constraint if exists clinica_agendamentos_consentimento_check;
alter table public.clinica_agendamentos add constraint clinica_agendamentos_consentimento_check check (consentimento or origem = 'recepcao');

drop policy if exists "agenda editor cria" on public.clinica_agendamentos;
create policy "agenda editor cria" on public.clinica_agendamentos for insert to authenticated
  with check (public.clinica_e_editor() and origem = 'recepcao');
grant insert, update on public.clinica_agendamentos to authenticated;

-- Pacientes (cadastro da recepção; nada de prontuário aqui)
create table if not exists public.clinica_pacientes (
  id uuid primary key default gen_random_uuid(),
  criado timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 120),
  telefone text not null default '' check (char_length(telefone) <= 40),
  email text not null default '' check (char_length(email) <= 160),
  nascimento date,
  convenio text not null default '' check (char_length(convenio) <= 80),
  observacao text not null default '' check (char_length(observacao) <= 500)
);
alter table public.clinica_pacientes enable row level security;
revoke all on public.clinica_pacientes from anon;
grant select, insert, update, delete on public.clinica_pacientes to authenticated;
drop policy if exists "pacientes editor" on public.clinica_pacientes;
create policy "pacientes editor" on public.clinica_pacientes for all to authenticated
  using (public.clinica_e_editor()) with check (public.clinica_e_editor());

-- O site também deixa de oferecer horários que a recepção marcou (já usa clinica_ocupados; nada a mudar).

-- Conferência: deve mostrar 1 e 4
select (select count(*) from information_schema.tables where table_name = 'clinica_pacientes') as pacientes,
       (select count(*) from information_schema.columns where table_name = 'clinica_agendamentos' and column_name in ('duracao', 'origem', 'paciente_id', 'observacao')) as colunas_novas;
