-- Site da clínica: banco no Supabase (rodar uma vez no SQL Editor de um projeto NOVO).
-- ANTES DE RODAR: troque email-do-editor@exemplo.com (linha marcada abaixo) pelo e-mail
-- do usuário que você vai criar em Authentication > Users. Pode rodar de novo sem estragar nada.

-- 1) Quem pode editar o site (só os e-mails desta lista, mesmo que alguém crie conta)
create table if not exists public.clinica_editores (email text primary key);
insert into public.clinica_editores (email) values (lower('email-do-editor@exemplo.com'))  -- <<< TROQUE AQUI
on conflict do nothing;
alter table public.clinica_editores enable row level security;  -- ninguém lê nem muda pela internet

create or replace function public.clinica_e_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.clinica_editores where email = lower(auth.jwt() ->> 'email'));
$$;

-- 2) Conteúdo do site (uma linha só; o painel salva aqui, o site lê daqui)
create table if not exists public.clinica_conteudo (
  id int primary key check (id = 1),
  dados jsonb not null default '{}'::jsonb check (pg_column_size(dados) < 500000),
  atualizado timestamptz not null default now()
);
insert into public.clinica_conteudo (id) values (1) on conflict do nothing;
alter table public.clinica_conteudo enable row level security;
drop policy if exists "conteudo publico" on public.clinica_conteudo;
create policy "conteudo publico" on public.clinica_conteudo for select to anon, authenticated using (true);
drop policy if exists "conteudo editor salva" on public.clinica_conteudo;
create policy "conteudo editor salva" on public.clinica_conteudo for update to authenticated
  using (public.clinica_e_editor()) with check (public.clinica_e_editor() and id = 1);
revoke insert, delete, truncate on public.clinica_conteudo from anon, authenticated;

-- 3) Mensagens do formulário (LGPD: só nome, contato e mensagem; apagadas depois de 12 meses)
create table if not exists public.clinica_mensagens (
  id uuid primary key default gen_random_uuid(),
  quando timestamptz not null default now(),
  nome text not null check (char_length(nome) between 2 and 80),
  contato text not null check (char_length(contato) between 6 and 120),
  mensagem text not null check (char_length(mensagem) between 5 and 1000),
  consentimento boolean not null check (consentimento)
);
create index if not exists clinica_mensagens_quando on public.clinica_mensagens (quando);
alter table public.clinica_mensagens enable row level security;
drop policy if exists "formulario envia" on public.clinica_mensagens;
create policy "formulario envia" on public.clinica_mensagens for insert to anon, authenticated with check (true);
drop policy if exists "editor le" on public.clinica_mensagens;
create policy "editor le" on public.clinica_mensagens for select to authenticated using (public.clinica_e_editor());
drop policy if exists "editor apaga" on public.clinica_mensagens;
create policy "editor apaga" on public.clinica_mensagens for delete to authenticated using (public.clinica_e_editor());
revoke update, truncate on public.clinica_mensagens from anon, authenticated;

-- Antes de gravar: data e id do servidor, limite contra robô e limpeza dos 12 meses
create or replace function public.clinica_antes_mensagem() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.id := gen_random_uuid();
  new.quando := now();
  new.nome := btrim(new.nome); new.contato := btrim(new.contato); new.mensagem := btrim(new.mensagem);
  -- ponytail: limite geral de 30 por hora (não por pessoa); suficiente para uma clínica pequena
  if (select count(*) from public.clinica_mensagens where quando > now() - interval '1 hour') >= 30 then
    raise exception 'Muitas mensagens agora';
  end if;
  delete from public.clinica_mensagens where quando < now() - interval '12 months';
  return new;
end $$;
drop trigger if exists clinica_antes_mensagem on public.clinica_mensagens;
create trigger clinica_antes_mensagem before insert on public.clinica_mensagens
  for each row execute function public.clinica_antes_mensagem();

-- 4) Fotos (médicos e recepção): qualquer um vê, só o editor envia
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clinica-fotos', 'clinica-fotos', true, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "clinica fotos editor envia" on storage.objects;
create policy "clinica fotos editor envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'clinica-fotos' and public.clinica_e_editor());
drop policy if exists "clinica fotos editor apaga" on storage.objects;
create policy "clinica fotos editor apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'clinica-fotos' and public.clinica_e_editor());

-- Conferência: deve mostrar 1 editor, 1 linha de conteúdo e o bucket de fotos
select (select count(*) from public.clinica_editores) as editores,
       (select count(*) from public.clinica_conteudo) as conteudo,
       (select count(*) from storage.buckets where id = 'clinica-fotos') as bucket_fotos;
