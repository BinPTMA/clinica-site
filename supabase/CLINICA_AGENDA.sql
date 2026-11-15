-- Agenda online da clínica (rodar uma vez no SQL Editor do Supabase da clínica, DEPOIS do CLINICA_SUPABASE.sql).
-- Pode rodar de novo sem estragar nada.
-- LGPD: guarda só nome e contato (nada de saúde) e apaga pedidos com mais de 12 meses.

create table if not exists public.clinica_agendamentos (
  id uuid primary key default gen_random_uuid(),
  criado timestamptz not null default now(),
  inicio timestamptz not null,
  medico text not null check (char_length(medico) between 2 and 80),
  servico text not null default '' check (char_length(servico) <= 120),
  nome text not null check (char_length(nome) between 2 and 80),
  contato text not null check (char_length(contato) between 6 and 120),
  consentimento boolean not null check (consentimento),
  status text not null default 'pendente' check (status in ('pendente', 'confirmado', 'presenca', 'cancelado')),
  token uuid not null default gen_random_uuid() unique
);
-- o mesmo médico não pode ter dois pedidos ativos no mesmo horário
create unique index if not exists clinica_agenda_unico on public.clinica_agendamentos (medico, inicio) where status <> 'cancelado';
create index if not exists clinica_agenda_inicio on public.clinica_agendamentos (inicio);
alter table public.clinica_agendamentos enable row level security;
revoke all on public.clinica_agendamentos from anon;
drop policy if exists "agenda editor le" on public.clinica_agendamentos;
create policy "agenda editor le" on public.clinica_agendamentos for select to authenticated using (public.clinica_e_editor());
drop policy if exists "agenda editor muda" on public.clinica_agendamentos;
create policy "agenda editor muda" on public.clinica_agendamentos for update to authenticated using (public.clinica_e_editor()) with check (public.clinica_e_editor());
revoke insert, delete, truncate on public.clinica_agendamentos from anon, authenticated;

-- Horários já ocupados de um médico (sem nenhum dado do paciente)
create or replace function public.clinica_ocupados(p_medico text, p_de date, p_ate date)
returns setof timestamptz language sql stable security definer set search_path = public as $$
  select inicio from public.clinica_agendamentos
  where medico = p_medico and status <> 'cancelado'
    and inicio >= p_de::timestamptz and inicio < (p_ate + 1)::timestamptz and p_ate - p_de <= 62;
$$;

-- Paciente pede um horário. Devolve o código (token) da página de confirmação.
create or replace function public.clinica_agendar(p_inicio timestamptz, p_medico text, p_servico text, p_nome text, p_contato text, p_consentimento boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if p_inicio < now() + interval '1 hour' or p_inicio > now() + interval '90 days' then raise exception 'Horario invalido'; end if;
  if not coalesce(p_consentimento, false) then raise exception 'Sem consentimento'; end if;
  -- ponytail: limite geral de 30 pedidos por hora e 3 por contato por dia; basta para uma clínica pequena
  if (select count(*) from public.clinica_agendamentos where criado > now() - interval '1 hour') >= 30 then raise exception 'Muitos pedidos agora'; end if;
  if (select count(*) from public.clinica_agendamentos where contato = btrim(p_contato) and criado > now() - interval '1 day') >= 3 then raise exception 'Muitos pedidos agora'; end if;
  delete from public.clinica_agendamentos where inicio < now() - interval '12 months';
  insert into public.clinica_agendamentos (inicio, medico, servico, nome, contato, consentimento)
  values (p_inicio, btrim(p_medico), btrim(coalesce(p_servico, '')), btrim(p_nome), btrim(p_contato), true)
  returning token into t;
  return t;
exception when unique_violation then raise exception 'Horario ocupado';
end $$;

-- Página de confirmação: o paciente vê o próprio pedido pelo código (só o primeiro nome)
create or replace function public.clinica_ver_agendamento(p_token uuid)
returns table (inicio timestamptz, medico text, servico text, status text, nome text)
language sql stable security definer set search_path = public as $$
  select inicio, medico, servico, status, split_part(nome, ' ', 1) from public.clinica_agendamentos where token = p_token;
$$;

-- Paciente confirma presença (depois que a recepção confirmou) ou cancela
create or replace function public.clinica_paciente_acao(p_token uuid, p_acao text)
returns text language plpgsql security definer set search_path = public as $$
declare s text;
begin
  if p_acao = 'presenca' then
    update public.clinica_agendamentos set status = 'presenca' where token = p_token and status = 'confirmado' and inicio > now() returning status into s;
  elsif p_acao = 'cancelar' then
    update public.clinica_agendamentos set status = 'cancelado' where token = p_token and status <> 'cancelado' and inicio > now() returning status into s;
  end if;
  if s is null then raise exception 'Nao foi possivel'; end if;
  return s;
end $$;

revoke all on function public.clinica_ocupados(text, date, date), public.clinica_agendar(timestamptz, text, text, text, text, boolean),
  public.clinica_ver_agendamento(uuid), public.clinica_paciente_acao(uuid, text) from public;
grant execute on function public.clinica_ocupados(text, date, date), public.clinica_agendar(timestamptz, text, text, text, text, boolean),
  public.clinica_ver_agendamento(uuid), public.clinica_paciente_acao(uuid, text) to anon, authenticated;

-- Conferência: deve mostrar 1
select count(*) as tabela_agenda from information_schema.tables where table_name = 'clinica_agendamentos';
