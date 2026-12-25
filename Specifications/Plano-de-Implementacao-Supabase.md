# Plano de Implementação — Supabase

> Documento de execução para os agentes que implementarão a integração. Baseado no guia de integração Supabase fornecido para o Pixel's Art Studio e adaptado à estrutura e aos dados existentes neste repositório.

## 1. Objetivo e estado atual

O objetivo é substituir o `localStorage` como fonte ativa de dados de negócio por persistência autenticada no PostgreSQL, mantendo os dados compartilhados por `group_id`. Materiais, embalagens e Gestão de Eventos usam o Supabase; eventos devem ser habilitados pela migração aditiva `supabase/migration_events_online.sql` antes da publicação do frontend. Os arquivos de backup e exportação continuam disponíveis; os dados locais não são apagados automaticamente.

**Já implementado:** login com contas existentes, sessão persistente, validação de exatamente uma associação em `group_members`, consultas somente de leitura às três tabelas de dados e redirecionamento das páginas protegidas quando não há sessão. A tela de login é `pages/login.html`. Cadastro público e criação/entrada em grupos pela interface não estão disponíveis.

**Migração de eventos:** a versão anterior armazenava eventos em `pixelsArtStudio.events.v1`. A tela online lê e grava no Supabase; se encontrar dados locais, apresenta prévia e pede confirmação. A cópia local permanece intacta. Eventos concluídos são retidos no servidor e exibidos sem limite de dois.

O DDL abaixo é o esquema registrado no guia original, fornecido pelo responsável; ainda não foi comparado com o banco em produção. As políticas desse guia permitem que qualquer membro escreva, mas a decisão de destino é `owner` com leitura/escrita e `member` somente leitura. O login exige um único grupo por usuário. A hospedagem informada é GitLab Pages. A URL e a chave pública já estão configuradas no cliente; nenhuma chave administrativa pode ser usada no navegador.

A migração de catálogo deve comparar dados locais e remotos antes de importar. Eventos locais também são importados somente após prévia e confirmação; um evento remoto em andamento só pode ser substituído se estiver completamente vazio, sem data, estoque ou vendas. Atualizações simultâneas do catálogo usam controle otimista por `version`. Vendas de eventos são registradas por RPC transacional, impedindo saldo negativo em operações concorrentes.

Manter o funcionamento atual enquanto a integração é desenvolvida. Não declarar sucesso de gravação remota antes da confirmação do Supabase e não ocultar erros de autenticação, rede ou autorização.

## 2. Diretrizes e decisões de arquitetura

- Manter as páginas estáticas e a execução no navegador; não introduzir backend próprio.
- Manter a aplicação estática em HTML, CSS e JavaScript sem bundler; o cliente JavaScript v2 já é carregado como módulo.
- Separar autenticação, acesso a dados e interface. Preservar os scripts atuais (`app.js`, `events-app.js`, `events-domain.js`, `events-storage.js`) e seus limites de responsabilidade; não mover cálculos para chamadas de banco.
- Centralizar a sessão e o `groupId` ativo em estado da aplicação. Nunca aceitar um `group_id` fornecido livremente pela interface como prova de autorização.
- Aplicar RLS em todas as tabelas acessíveis pela API. Não confiar na filtragem de grupo feita pelo navegador.
- A URL do projeto e a chave pública publishable/anon podem estar no frontend. Nunca adicionar `service_role`, secret key, senha de banco ou token administrativo ao código, ao histórico Git ou aos logs.
- A hospedagem informada é GitLab Pages. Validar os caminhos relativos e as URLs permitidas de autenticação nesse domínio; não criar nem alterar pipeline sem solicitação.
- A autenticação e a persistência remota exigirão conexão. Não oferecer gravação offline com sincronização automática na primeira versão da integração.

## 3. Inventário real dos dados existentes

O código efetivamente usa duas chaves. Não usar os nomes de chave sugeridos no guia de origem sem uma migração deliberada.

| LocalStorage | Conteúdo atual | Destino remoto recomendado |
|---|---|---|
| `pixelsArtStudio.items.v1` | Array de `{ id, nome, precoUnitario, categoria, ativo }`; `categoria` é `MATERIAL` ou `EMBALAGEM`. Materiais e embalagens estão na **mesma** lista e os IDs locais são texto. | Dividido entre `materials`/`packaging`; mantém UUID como PK e usa `legacy_id` para reconhecer os registros locais importados. |
| `pixelsArtStudio.events.v1` | Objeto `{ current, history }`. `current` contém evento em andamento; `history` contém até dois eventos concluídos. Eventos, produtos, vendas e itens vendidos têm IDs textuais e estão aninhados. | Importado para `events`, `event_products`, `event_sales` e `event_sale_items` por RPC, com `legacy_id` para idempotência e snapshots relacionais para vendas. |

O formato detalhado dos eventos é validado por `js/events-storage.js`. O backup de materiais tem `version: 1` e uma lista `items`. A importação/exportação de estoque e vendas da Gestão de Eventos é outro formato, próprio da tela de eventos; não confundir esses arquivos.

Se `pixelsArtStudio.items.v1` não existir, o primeiro carregamento remoto deve permanecer vazio; não importar automaticamente os cadastros padrão. Se a chave já existir por ter sido criada por uma versão anterior, mostrar os registros na prévia de migração e pedir confirmação.

**Não há configurações de precificação persistidas localmente atualmente.** Tempo de produção, custo por minuto, margem e taxa são entradas da tela de chaveiros. O DDL de referência define `pricing_settings(id, group_id, setting_key, setting_value jsonb, created_at, updated_at, updated_by)` e unicidade por `(group_id, setting_key)`; comparar com o banco real antes de qualquer alteração. A tabela e sua leitura de validação já existem no fluxo de login, mas a migração de configurações de cálculo permanece fora desta etapa.

## 4. Escopo recomendado em entregas

### Etapa inicial — login isolado e leitura (implementada)

1. Usar contas previamente criadas; sem cadastro público, criação de usuários ou alteração de dados.
2. Manter a sessão entre páginas e recarregamentos; redirecionar páginas da aplicação para o login se não houver sessão autenticada.
3. Validar uma única associação do usuário a `group_members`; bloquear consultas se a associação estiver ausente, ambígua ou inacessível.
4. Consultar `materials`, `packaging` e `pricing_settings` somente após validar o grupo.
5. Em falha de consulta de dados, informar o erro sem encerrar automaticamente a sessão; oferecer nova tentativa.
6. Manter o login separado das ferramentas. A proteção de acesso não altera a persistência local nem habilita gravações nesta etapa.

### Próxima etapa — substituir persistência local por dados compartilhados

1. Comparar o DDL do guia com as colunas e políticas reais antes de executar qualquer alteração; não aplicar DDL às cegas.
2. Migrar `cost numeric(12,4)` para o modelo `unit_price numeric(20,8)` definido na arquitetura, preservando valores e os campos existentes `unit`, `notes` e `updated_by`. Adicionar `active`, `legacy_id` e `version` conforme a arquitetura.
3. Garantir a regra de um grupo por usuário no banco, além da validação já feita pela aplicação.
4. Mapear `categoria` para a tabela, `id` para `legacy_id`, `nome` para `name`, `precoUnitario` para `unit_price` e `ativo` para `active`. Preservar `unit` e `notes` existentes; como a interface atual não os edita, não os substituir por nulo/vazio.
5. Tornar materiais/embalagens remotos para o único grupo autenticado. Se não houver chave local, usar o catálogo remoto (vazio quando não há linhas) sem importar defaults.
6. Apresentar prévia local/remota. Por padrão, preservar o remoto; permitir substituir por dados locais apenas após confirmação; permitir manter ambos apenas quando não houver violação de unicidade. Registros já migrados não devem ser reimportados automaticamente.
7. Fazer CRUD online, com escrita apenas por `owner` e leitura por `member`. Atualizar a interface após confirmação do banco; falhas de rede não salvam em modo offline nem retornam sucesso simulado.
8. Usar `version` para atualizações condicionais; conflito significa nenhuma linha atualizada, manter a versão do servidor e pedir recarga/decisão explícita.
9. Assinar Realtime para materiais/embalagens e reconciliar eventos recebidos com IDs estáveis.
10. Manter exportações/backups e as chaves originais até validar a migração; após a confirmação, não continuar gravando no LocalStorage em paralelo.
11. Não criar configurações de cálculo nem migrar eventos nesta etapa; as configurações atuais não são persistidas localmente.

### Etapa posterior — parâmetros de precificação

Configurações de precificação continuam adiadas. Eventos usam as tabelas relacionais existentes e a RPC de vendas descrita em `supabase/migration_events_online.sql`.

## 5. Modelo remoto e migração do esquema

Os IDs remotos são UUID. Materiais e embalagens locais usam IDs textuais como `item_...`; manter UUID como PK e relacionar cada registro importado por `legacy_id`, único dentro do grupo quando preenchido. O DDL a seguir é referência fornecida pelo responsável, não resultado de introspecção do banco publicado.

### DDL original informado

| Tabela | Estrutura e restrições do DDL de referência |
|---|---|
| `groups` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `name text NOT NULL`, `invite_code text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(6), 'hex')`, `created_at timestamptz NOT NULL DEFAULT now()`. |
| `group_members` | `group_id uuid` e `user_id uuid` NOT NULL, FKs com `ON DELETE CASCADE` para `groups` e `auth.users`; `role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member'))`, `created_at timestamptz NOT NULL DEFAULT now()`; PK `(group_id, user_id)`. |
| `materials` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE`, `name text NOT NULL`, `unit text`, `cost numeric(12,4) NOT NULL DEFAULT 0`, `notes text`, `created_at`/`updated_at timestamptz NOT NULL DEFAULT now()`, `updated_by uuid REFERENCES auth.users(id)`; `UNIQUE (group_id, name)`. |
| `packaging` | Mesmo padrão de materiais, sem `unit`; `id` UUID default, `cost numeric(12,4) NOT NULL DEFAULT 0`, `notes text`, auditoria e `UNIQUE (group_id, name)`. |
| `pricing_settings` | `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE`, `setting_key text NOT NULL`, `setting_value jsonb NOT NULL DEFAULT '{}'::jsonb`, auditoria; `UNIQUE (group_id, setting_key)`. |

O guia define RLS habilitada nas cinco tabelas e `is_group_member(uuid)` como função de verificação. Suas políticas de escrita permitem CRUD a qualquer membro; isso **não** corresponde à autorização alvo abaixo. O DDL depende de `pgcrypto` para geração de convites e UUIDs; verificar a extensão. A função informada usa SQL `STABLE`, `SECURITY DEFINER` e `search_path = ''`, com execução concedida a `authenticated` e revogada de `public`; confirmar definição e grants efetivos.

### Alterações alvo antes da gravação pelo frontend

Comparar o schema real com a referência e aplicar uma migração versionada, preservando os dados existentes:

- Renomear `materials.cost` e `packaging.cost` para `unit_price` e ampliar de `numeric(12,4)` para `numeric(20,8)`. A ampliação de escala preserva os valores atuais; validar contagens e valores antes/depois. Não manter duas colunas concorrentes para o mesmo preço.
- Manter `unit`, `notes` e `updated_by`; a migração adiciona `updated_by` como UUID com referência a `auth.users` quando a coluna estiver ausente. O banco deve definir `updated_by = auth.uid()` em inserções e atualizações (trigger ou validação equivalente); em atualizações, também incrementar `version` e atualizar `updated_at`.
- Adicionar `active boolean NOT NULL DEFAULT true`, `legacy_id text` e `version integer NOT NULL DEFAULT 1` a `materials` e `packaging`. Adicionar unicidade `(group_id, legacy_id)` quando `legacy_id` não for nulo.
- Adicionar `version integer NOT NULL DEFAULT 1` também a `pricing_settings`, para concorrência em uma etapa futura, sem migrar novas configurações nesta etapa.
- A PK atual de `group_members` permite várias associações por usuário. Como a aplicação e a decisão de produto exigem um grupo por usuário, garantir `UNIQUE (user_id)` no banco após verificar e resolver eventuais associações duplicadas.
- O DDL de referência já impõe `UNIQUE (group_id, name)` em materiais e embalagens. Mantê-la nesta etapa; “manter ambos” na importação só é possível quando os nomes forem distintos. Remover essa restrição exigiria decisão e migração de produto separadas.
- A função/trigger de sincronização deve incrementar `version` em toda atualização e definir `updated_at = now()` e `updated_by = auth.uid()`. O banco também deve garantir `updated_by = auth.uid()` na inserção. Instalar a lógica necessária nas três tabelas versionadas.

Não aplicar `CREATE TABLE IF NOT EXISTS` como se verificasse/atualizasse uma tabela já existente, nem executar `ALTER` sem inspecionar os dados e as restrições reais. Se o schema publicado diferir, adaptar a migração ao estado efetivo e verificar se políticas antigas precisam ser removidas.

### Grupos e convites

- Conforme o resumo recebido, já existem `create_family_group(group_name)`, `join_family_group(invite_code_input)` e `is_group_member(target_group_id)`. Conferir as assinaturas, grants e comportamento das funções; não as recriar sem necessidade. A próxima etapa não inclui fluxo de criação/entrada em grupo.
- A interface atual não cria grupos nem entra por convite; ela exige uma associação já existente. Não inserir associações diretamente do navegador.
- O resumo informa que convites não expiram nem têm limite de utilização. Confirmar se esse comportamento é aceitável antes de disponibilizar criação/entrada por convite na interface.
- Ambos os papéis podem escrever nas políticas descritas no guia; substituir essa autorização para que `owner` possa escrever e `member` somente ler.
- O DDL de referência não garante um grupo por usuário. A restrição única e a validação de dados existentes são pré-requisitos da integração.

### RLS obrigatório

Manter RLS em todas as tabelas. Para `materials`, `packaging` e `pricing_settings`, `SELECT` deve validar associação do usuário autenticado ao `group_id`; `INSERT`, `UPDATE` e `DELETE` devem exigir também papel `owner`, ainda que a edição de configurações pela interface fique adiada. Em atualizações, validar tanto a linha antiga quanto a nova (`USING` e `WITH CHECK`) para impedir transferência entre grupos. Usar uma verificação segura de papel que não cause recursão de RLS. Não considerar uma política nova suficiente sem listar e revisar as antigas: políticas permissivas podem ser combinadas por `OR`.

Políticas de `groups` e `group_members` devem revelar somente o mínimo necessário aos membros. Operações privilegiadas de convite devem ocorrer via RPC segura, não expondo a tabela ou segredo de convite ao frontend. Testar com dois grupos distintos e duas contas, incluindo tentativas com IDs de grupo adulterados.

### Verificação obrigatória do banco publicado

Antes de executar a migração de schema, executar no SQL Editor as consultas somente de leitura abaixo e comparar o resultado com o DDL original. A confirmação do responsável descreve o modelo planejado, mas não substitui a inspeção do banco efetivo.

```sql
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('groups', 'group_members', 'materials', 'packaging', 'pricing_settings')
ORDER BY table_name, ordinal_position;
```

```sql
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('groups', 'group_members', 'materials', 'packaging', 'pricing_settings')
ORDER BY tablename, policyname;
```

Verificar também restrições e triggers existentes antes de adicionar unicidade, `version` ou triggers novos:

```sql
SELECT c.relname AS table_name, con.conname, con.contype, pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con
JOIN pg_class c ON c.oid = con.conrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('groups', 'group_members', 'materials', 'packaging', 'pricing_settings')
ORDER BY c.relname, con.conname;
```

```sql
SELECT event_object_table AS table_name, trigger_name, event_manipulation, action_timing, action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table IN ('materials', 'packaging', 'pricing_settings')
ORDER BY event_object_table, trigger_name;
```

## 6. Estrutura e inicialização do frontend

Módulos já presentes:

```text
js/
  supabase.js          # cliente v2 e configuração pública
  login.js             # login, validação de grupo e consultas de leitura
  auth-guard.js        # valida sessão e redireciona páginas protegidas
  protected-page.js    # carrega ferramentas após validar a sessão
  storage.js           # persistência local atual de materiais/embalagens
  events-storage.js    # persistência local atual de eventos
```

Ao substituir o armazenamento, separar acesso remoto das regras de domínio e da interface. O cliente deve falhar com mensagem explícita se a biblioteca/configuração não estiver disponível. Não incluir fallback que pareça indicar dados remotos carregados quando só houver dados locais.

Ordem de inicialização:

1. Mostrar estado de carregamento e recuperar a sessão persistida.
2. Sem sessão: redirecionar para `pages/login.html` e não carregar os scripts das ferramentas.
3. Com sessão: recuperar a associação existente; a implementação atual exige exatamente um grupo.
4. Carregar itens/configurações do grupo pelo módulo de dados e exibir erros reais.
5. Iniciar assinaturas Realtime uma única vez para o grupo ativo, se a etapa for aprovada.
6. No logout, expiração ou troca de grupo: remover canais, cancelar/ignorar respostas atrasadas do grupo anterior e limpar estado privado em memória.

O callback `onAuthStateChange` deve atualizar estado síncrono e encaminhar tarefas assíncronas para função separada; não executar consultas longas dentro do callback.

## 7. Migração do LocalStorage

Executar por navegador/perfil e por grupo; os dados de um navegador não podem ser inferidos de outro dispositivo.

1. Exportar os cadastros locais antes da migração; preservar a chave original até validar a cópia remota.
2. Por navegador e grupo, ler e validar `pixelsArtStudio.items.v1`, dividir por categoria e mostrar contagens/erros antes da confirmação.
3. Não migrar `pixelsArtStudio.events.v1` nem criar configurações de cálculo nesta etapa.
4. Detectar dados remotos existentes antes de importar. Se só houver dados locais, oferecer importação; se só houver remotos, carregá-los; se houver ambos, comparar e apresentar diferenças/conflitos antes de qualquer gravação.
5. Identificar por UUID quando disponível; caso contrário, usar `legacy_id`. Nome pode sinalizar possível duplicidade, mas não é identidade definitiva. Devido à unicidade de nome no DDL original, manter ambos exige nomes distintos.
6. Por conflito: preservar remoto como padrão; substituir pelo local somente após confirmação explícita; manter ambos apenas se forem registros diferentes e respeitarem as restrições. Não reaplicar nem sobrescrever automaticamente.
7. Importar em lote idempotente usando `legacy_id`; confirmar no servidor cada gravação antes de mostrar sucesso. Não reimportar automaticamente itens já correlacionados.
8. Sem chave local existente, não importar defaults. Manter backups/exportações e não limpar a chave local automaticamente. Após confirmar a migração, parar de gravar no LocalStorage em paralelo.

Usar a unicidade de `(group_id, legacy_id)` como garantia remota de idempotência: itens já importados são reconhecidos pelo identificador local e não são inseridos de novo. Um marcador local pode melhorar a interface, mas não é a fonte de verdade; não criar tabela de lotes sem requisito adicional.

## 8. Salvamento e Realtime

- Manter regras e cálculos em funções de domínio sem chamadas diretas ao banco.
- Após confirmação de edição, validar e persistir; exibir `Salvando...`, `Salvo` somente após resposta bem-sucedida, ou erro com opção de tentar novamente.
- Lidar explicitamente com falhas de rede, sessão expirada e conflito de autorização. Falha de conexão significa que a alteração não foi salva; não permitir edição offline nesta primeira versão.
- Em cada atualização, enviar os campos editáveis e filtrar por `id` e `version` lida. O trigger incrementa a versão e atualiza auditoria. Se nenhuma linha for retornada/afetada, tratar como conflito: preservar o remoto, informar que houve alteração em outro dispositivo e oferecer recarga; não reaplicar automaticamente a alteração local.
- Aplicar debounce somente em campos que salvam durante digitação; não disparar gravações por caractere desnecessariamente.
- A decisão mais recente inclui Realtime para `materials` e `packaging`: habilitar as tabelas na publicação, assinar o grupo ativo e atualizar/reconciliar a interface quando outro dispositivo alterar dados. Realtime complementa, mas não substitui, a verificação de `version`; evitar sobrescrever uma edição local pendente com evento remoto.
- Estado de cache local, se introduzido, deve ser apresentado como cache e reconciliado com o servidor; não tratá-lo como sincronizado.

## 9. Gestão de Eventos — persistência online

A inspeção do schema publicado confirmou as tabelas `events`, `event_products`, `event_sales` e `event_sale_items`, com as colunas e relações descritas em [Arquitetura SQL dos dados da aplicação](Arquitetura-SQL-Dados-da-Aplicacao.md). As políticas existentes permitem gravações de proprietário em eventos e produtos e leitura por grupo nas vendas; a migração aditiva adiciona as políticas de leitura ausentes, preserva as políticas necessárias e impede alterações de estoque após a conclusão.

A gravação de venda usa `pixelsart_register_event_sale`, que bloqueia o evento e os produtos, valida saldo/preço e grava a venda, seus snapshots e a redução de estoque na mesma transação. Um identificador de requisição evita duplicar a venda após uma resposta de rede perdida. A substituição do estoque também é transacional.

Todos os eventos concluídos são retidos e exibidos. A migração local é idempotente, exige prévia/confirmação e preserva a chave local, inclusive os saldos inicial e disponível registrados no backup. Se já houver um evento remoto em andamento com data, estoque ou vendas, o evento local permanece no navegador; um placeholder remoto totalmente vazio pode ser substituído pelo evento local. Reaplicar a função atualizada em `supabase/migration_events_online.sql` antes de publicar o frontend.

## 10. Implantação e segredos

- Hospedar os arquivos no GitLab Pages informado, validando caminhos relativos e regras de autenticação. Não adicionar rotas de servidor.
- Configurar URLs de site e redirecionamento permitidas em Supabase Auth para desenvolvimento e domínio publicado.
- Usar somente chave publishable/anon no navegador; chave pública não substitui RLS.
- Nunca salvar credenciais secretas em Git, arquivos publicados, logs, backups ou LocalStorage.
- Confirmar que a versão CDN escolhida é Supabase JS v2 e que o carregamento respeita os caminhos do site.

## 11. Plano de testes e critérios de aceite

### Preparação e banco

- [ ] Colunas, tipos, defaults, restrições e políticas do banco publicado comparados com o DDL original; funções RPC existentes revisadas. Modelo de eventos permanece conceitual/adiado.
- [ ] RLS habilitada nas cinco tabelas informadas; usuário anônimo não lê nem altera dados.
- [ ] Contas de grupos distintos não leem nem alteram dados alheios, mesmo adulterando `group_id`.
- [ ] `owner` pode escrever e `member` somente ler, aplicado e testado por RLS.
- [ ] A regra de um grupo por usuário é garantida no banco.
- [ ] Entrada em grupo sem convite válido é rejeitada; decidir como tratar convites sem expiração/limite.
- [ ] Restrições antigas permissivas foram identificadas e removidas/ajustadas para não contornar as políticas-alvo.
- [ ] `unit_price numeric(20,8)`, `active`, `legacy_id`, `version`, auditoria e índices foram migrados sem perda dos dados originais; versão/teste do trigger confirmados.

### Persistência e dados

- [ ] Sessão persistente só carrega dados do grupo obtido por associação autenticada.
- [ ] Materiais e embalagens são lidos e gravados remotamente; gravações mostram sucesso somente após confirmação do banco.
- [ ] Migração de itens é revisável e idempotente; remoto é preservado por padrão, sobrescrita local exige confirmação e manter ambos respeita unicidade.
- [ ] Eventos, produtos e vendas carregam do grupo autenticado; owner grava e member somente lê.
- [ ] Venda registra snapshots, total e redução de estoque atomicamente, inclusive sob requisições concorrentes.
- [ ] Migração de eventos locais exige confirmação, é idempotente e não apaga a cópia do navegador.
- [ ] Histórico remoto mantém todos os eventos concluídos; estoque/vendas exportados preservam snapshots.
- [ ] Falhas de rede/autorização não retornam dados locais como se fossem atuais/sincronizados.
- [ ] Atualização com versão obsoleta produz conflito explícito sem sobrescrita silenciosa; recarga busca a versão remota.
- [ ] Realtime atualiza materiais e embalagens quando alterados em outro dispositivo, sem perder edições pendentes locais.

### Migração e publicação

- [ ] Migração separa corretamente `MATERIAL` e `EMBALAGEM`, preserva preços/status e mapeia IDs UUID/texto sem perder referências.
- [ ] Dados remotos existentes não são substituídos silenciosamente; dados locais/backup permanecem após a migração confirmada.
- [ ] Nenhuma configuração inexistente é inferida ou importada como se fosse dado salvo.
- [ ] Testado em desktop, celular, servidor local HTTP e endereço estático publicado.
- [ ] Nenhuma chave secreta aparece nos arquivos entregues; URL e chave pública são as únicas configurações client-side.

### Eventos (etapa posterior)

- [ ] Venda, linhas e redução de saldo são atômicas sob requisições simultâneas.
- [ ] Snapshot de preço promocional e nome do produto permanece no histórico.
- [ ] Importação/exportação existente continua válida e não é confundida com a migração de preços.
