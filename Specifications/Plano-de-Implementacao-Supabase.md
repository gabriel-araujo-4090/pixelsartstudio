# Plano de Implementação — Supabase

> Documento de execução para os agentes que implementarão a integração. Baseado no guia de integração Supabase fornecido para o Pixel's Art Studio e adaptado à estrutura e aos dados existentes neste repositório.

## 1. Objetivo e estado atual

O objetivo da próxima versão é que os dados persistidos pela aplicação — cadastros e, após modelagem própria, os dados da Gestão de Eventos — passem a ser armazenados no Supabase e compartilhados entre membros autorizados. O Supabase será a fonte remota; não será criado um servidor próprio. A implementação será dividida em etapas, começando por uma validação isolada de autenticação e leitura.

**A primeira etapa está limitada a login e consulta somente de leitura** em uma página separada. Ela valida e-mail/senha, exige exatamente uma associação em `group_members` e só então consulta materiais, embalagens e configurações. Não altera nem migra o `localStorage`, não bloqueia as ferramentas existentes e não oferece cadastro público.

A aplicação é HTML, CSS e JavaScript sem bundler e continua usando `localStorage` nas ferramentas existentes até que as etapas de migração e persistência remota sejam implementadas. A URL e a chave pública publishable foram fornecidas para a página de validação; a existência das tabelas, suas colunas, políticas RLS e o acesso real ainda precisam ser confirmados no projeto Supabase. A página de validação pode consultar o Supabase em modo somente leitura para realizar essa verificação, mas as ferramentas não devem usar o banco nem gravar dados antes de a configuração e as políticas estarem validadas.

Manter o funcionamento atual enquanto a integração é desenvolvida. Não declarar sucesso de gravação remota antes da confirmação do Supabase e não ocultar erros de autenticação, rede ou autorização.

## 2. Diretrizes e decisões de arquitetura

- Manter as páginas estáticas e a execução no navegador; não introduzir backend próprio.
- Usar o cliente oficial Supabase JS v2. Como o projeto não tem build atualmente, avaliar a UMD/CDN oficial antes de adicionar bundler. Se usar CDN, fixar a versão e carregar o cliente antes da aplicação em **todas** as páginas que o utilizarem.
- Separar autenticação, acesso a dados e interface. Preservar os scripts atuais (`app.js`, `events-app.js`, `events-domain.js`, `events-storage.js`) e seus limites de responsabilidade; não mover cálculos para chamadas de banco.
- Centralizar a sessão e o `groupId` ativo em estado da aplicação. Nunca aceitar um `group_id` fornecido livremente pela interface como prova de autorização.
- Aplicar RLS em todas as tabelas acessíveis pela API. Não confiar na filtragem de grupo feita pelo navegador.
- A URL do projeto e a chave pública publishable/anon podem estar no frontend. Nunca adicionar `service_role`, secret key, senha de banco ou token administrativo ao código, ao histórico Git ou aos logs.
- O guia de origem cita GitLab Pages, mas este checkout não estabelece qual host está em produção. Confirmar o host estático antes de configurar URLs de redirecionamento e o pipeline de publicação; não assumir nem criar um pipeline sem essa confirmação.
- A autenticação e a persistência remota exigirão conexão. Não oferecer gravação offline com sincronização automática na primeira versão da integração.

## 3. Inventário real dos dados existentes

O código efetivamente usa duas chaves. Não usar os nomes de chave sugeridos no guia de origem sem uma migração deliberada.

| LocalStorage | Conteúdo atual | Destino remoto recomendado |
|---|---|---|
| `pixelsArtStudio.items.v1` | Array de `{ id, nome, precoUnitario, categoria, ativo }`; `categoria` é `MATERIAL` ou `EMBALAGEM`. Materiais e embalagens estão na **mesma** lista. | Dividir em `materials` e `packaging` durante a importação, filtrando por `categoria`; preservar `id`, nome, preço e status ativo. |
| `pixelsArtStudio.events.v1` | Objeto `{ current, history }`. `current` contém evento em andamento; `history` contém até dois eventos concluídos. Cada evento contém produtos, vendas e itens vendidos aninhados. | Não faz parte da etapa inicial de leitura nem da primeira etapa de sincronização de preços. Migrar na entrega de eventos, usando modelo relacional e regras transacionais descritas na seção 9. |

O formato detalhado dos eventos é validado por `js/events-storage.js`. O backup de materiais tem `version: 1` e uma lista `items`. A importação/exportação de estoque e vendas da Gestão de Eventos é outro formato, próprio da tela de eventos; não confundir esses arquivos.

**Não há configurações de precificação persistidas atualmente.** Tempo de produção, custo por minuto, margem e taxa são entradas da tela de chaveiros. Não existe no repositório uma chave geral nem listas separadas de preço persistidas para materiais e embalagens. Antes de migrar configurações, o responsável pelo produto deverá decidir quais desses valores serão compartilhados, quais serão defaults e como serão inicializados. Não criar valores ou preferências silenciosamente.

## 4. Escopo recomendado em entregas

### Etapa inicial — login isolado e leitura

1. Usar contas previamente criadas; sem cadastro público, criação de usuários ou alteração de dados.
2. Manter a sessão entre páginas e recarregamentos; redirecionar páginas da aplicação para o login se não houver sessão autenticada.
3. Validar uma única associação do usuário a `group_members`; bloquear consultas se a associação estiver ausente, ambígua ou inacessível.
4. Consultar `materials`, `packaging` e `pricing_settings` somente após validar o grupo.
5. Em falha de consulta de dados, informar o erro sem encerrar automaticamente a sessão; oferecer nova tentativa.
6. Manter o login separado das ferramentas. A proteção de acesso não altera a persistência local nem habilita gravações nesta etapa.

### Entrega A — contas, grupos e Gestão de Preços

1. Tela de cadastro/login, recuperação de sessão e logout.
2. Criação de grupo ou entrada por convite válido.
3. Persistência remota de materiais e embalagens, com carregamento e estados de salvamento/erro.
4. Migração manual e confirmada dos itens locais para o grupo escolhido.
5. Sincronização Realtime dos itens entre usuários do mesmo grupo.

### Entrega B — parâmetros de precificação

Após a decisão de produto sobre quais parâmetros serão compartilhados, persistir cada configuração identificada por um nome estável (por exemplo, `keychain`, `packaging` ou `general`) e seu JSON validado. Não gravar os valores transitórios de cada cálculo como configuração global por acidente.

### Entrega C — Gestão de Eventos (necessária para completar a migração, dependente)

A Gestão de Eventos tem seu próprio formato, regras de imutabilidade histórica e atualização de estoque após venda. Ela faz parte do objetivo de retirar os dados de negócio do armazenamento local, mas não deve ser migrada como efeito colateral da Entrega A. Definir e testar o modelo e a atomicidade transacional antes de habilitar acesso simultâneo por múltiplos usuários.

## 5. Modelo remoto de referência

Usar UUIDs para os grupos e usuários; para preservar identificadores locais durante uma migração inicial, manter os IDs dos itens como texto ou armazenar um `legacy_id` único por grupo. Escolher e documentar uma única estratégia antes da criação das tabelas.

### Tabelas mínimas da Entrega A

| Tabela | Campos mínimos | Regras |
|---|---|---|
| `groups` | `id`, `name`, `created_at`, metadados de convite privados | Não expor leitura irrestrita nem listar códigos de convite publicamente. |
| `group_members` | `group_id`, `user_id`, `role`, `created_at` | Chave única para associação; `user_id` deve corresponder à sessão autenticada. |
| `materials` | `id`, `group_id`, `name`, `unit_price`, `active`, `created_at`, `updated_at` | Toda leitura/escrita autorizada somente a membros do grupo. |
| `packaging` | `id`, `group_id`, `name`, `unit_price`, `active`, `created_at`, `updated_at` | Mesmas restrições de isolamento; a origem local é a categoria `EMBALAGEM`. |
| `pricing_settings` | `id`, `group_id`, `setting_key`, `value` (JSONB), `updated_at` | Restrição única `(group_id, setting_key)`; criar somente para configurações cuja semântica e defaults foram definidos. |

Adicionar índices em `group_id` e restrições únicas apropriadas. Preços devem usar `numeric`, não ponto flutuante binário no banco. Validar valores não negativos no banco além da interface.

### Grupos e convites

- Implementar funções RPC como `create_family_group` e `join_family_group` com validação no banco e execução segura.
- A entrada exige código de convite válido; nunca inserir associação diretamente a partir do navegador.
- Convites devem ter entropia suficiente e não ser recuperáveis por consultas de listagem. Preferir armazenar hash do token ou mecanismo equivalente, limitar tentativas e permitir rotação/revogação.
- Definir claramente quem pode criar, consultar, rotacionar e revogar convite; só disponibilizar ao membro autorizado.
- Usar associação retornada por consulta segura a `group_members` para obter o grupo atual. Se houver mais de um grupo por usuário, apresentar seleção explícita em vez de escolher arbitrariamente.

### RLS obrigatório

Habilitar RLS em todas as tabelas. Em `materials`, `packaging` e `pricing_settings`, as políticas de `SELECT`, `INSERT`, `UPDATE` e `DELETE` devem validar associação do usuário autenticado ao `group_id` da linha. Em atualizações, verificar tanto a linha antiga quanto a nova (por exemplo, política `USING` e `WITH CHECK`) para impedir transferência de registro entre grupos.

Políticas de `groups` e `group_members` devem revelar somente o mínimo necessário aos membros. Operações privilegiadas de convite devem ocorrer via RPC segura, não expondo a tabela ou segredo de convite ao frontend. Testar com dois grupos distintos e duas contas, incluindo tentativas com IDs de grupo adulterados.

## 6. Estrutura e inicialização do frontend

Adaptar os nomes à organização atual; a árvore abaixo é sugestão e não autoriza duplicar módulos existentes:

```text
js/
  supabase-config.js   # URL e chave pública de configuração
  supabase.js          # inicialização e verificação do cliente v2
  auth.js              # cadastro, login, logout e observação de sessão
  database.js          # helpers comuns de erro e grupo, se necessário
  materials.js         # acesso remoto aos materiais
  packaging.js         # acesso remoto às embalagens
  pricing.js           # somente após definição dos parâmetros
  sync.js              # Realtime e estado de sincronização
```

O cliente deve falhar com mensagem explícita se a biblioteca/configuração não estiver disponível. Não incluir fallback que pareça indicar dados remotos carregados quando só houver dados locais.

Ordem de inicialização:

1. Mostrar estado de carregamento e chamar `auth.getSession()`.
2. Sem sessão: mostrar acesso/cadastro e manter a área privada bloqueada.
3. Com sessão: recuperar o grupo por associação ou pedir criação/entrada por convite.
4. Carregar itens/configurações do grupo pelo módulo de dados e exibir erros reais.
5. Iniciar assinaturas Realtime uma única vez para o grupo ativo.
6. No logout, expiração ou troca de grupo: remover canais, cancelar/ignorar respostas atrasadas do grupo anterior e limpar estado privado em memória.

O callback `onAuthStateChange` deve atualizar estado síncrono e encaminhar tarefas assíncronas para função separada; não executar consultas longas dentro do callback.

## 7. Migração manual do LocalStorage

Executar por navegador/perfil e por grupo; os dados de um navegador não podem ser inferidos de outro dispositivo.

1. Antes da migração, incentivar exportação do backup JSON atual e não apagar nem regravar as chaves locais.
2. Depois do login e da escolha do grupo, ler `pixelsArtStudio.items.v1`, validar sua estrutura e separar registros por categoria.
3. Informar quais registros serão importados e quantos são materiais/embalagens; pedir confirmação explícita.
4. Se as tabelas remotas do grupo já tiverem dados, bloquear substituição automática. Oferecer estratégia explícita (por exemplo, mesclar apenas IDs ausentes ou cancelar para revisão); nunca sobrescrever silenciosamente dados existentes.
5. Importar com operação idempotente/controle de lote para que repetir a ação não duplique nem altere dados inesperadamente. Validar a gravação remota antes de exibir sucesso.
6. Marcar a migração como concluída somente depois da confirmação do banco. Manter a cópia local e o backup; não limpar automaticamente o LocalStorage.
7. Separar a migração de configurações: hoje não existem valores persistidos para importar. Para eventos, aguardar a Entrega C.

Registrar o estado de importação associado ao grupo/usuário e um identificador/hash do lote de origem para evitar importações duplicadas. O marcador local pode melhorar a interface, mas não pode ser a única garantia de idempotência.

## 8. Salvamento e Realtime

- Manter regras e cálculos em funções de domínio sem chamadas diretas ao banco.
- Após confirmação de edição, validar e persistir; exibir `Salvando...`, `Salvo` somente após resposta bem-sucedida, ou erro com opção de tentar novamente.
- Lidar explicitamente com falhas de rede, sessão expirada, conflito de autorização e gravações fora de ordem. Usar `updated_at`/versão ou controle equivalente conforme necessário.
- Aplicar debounce somente em campos que salvam durante digitação; não disparar gravações por caractere desnecessariamente.
- Usar canais Realtime filtrados por tabela e grupo, reconciliar eventos com IDs estáveis e remover canais ao trocar de grupo ou sair.
- Estado de cache local, se introduzido, deve ser apresentado como cache e reconciliado com o servidor; não tratá-lo como sincronizado.

## 9. Gestão de Eventos — requisitos para eventual sincronização

Na Entrega C, mapear o `current` e cada entrada de `history` para eventos, produtos, vendas e linhas de venda relacionadas. Preservar snapshots de nome, preço, subtotal e total da venda, mesmo após remover produto do estoque ou concluir evento.

O registro remoto de uma venda deve ser atômico: validar quantidades contra saldos atuais e reduzir estoque na mesma transação que grava venda e linhas. Não confiar em leitura-gravação separadas no cliente, pois dois dispositivos poderiam vender o mesmo saldo. Implementar operação transacional/RPC com autorização do membro do grupo e testar concorrência.

Manter limite de dois eventos concluídos somente se essa regra continuar sendo requisito de produto após a migração; não apagar eventos sem confirmar retenção e política de backup. Conclusão e gravação da venda devem ser operações explícitas, testadas e auditáveis.

## 10. Implantação e segredos

- Hospedar os arquivos em serviço estático compatível com caminhos relativos existentes; GitLab Pages só deve ser usado se confirmado como destino. Não adicionar rotas de servidor.
- Configurar URLs de site e redirecionamento permitidas em Supabase Auth para desenvolvimento e domínio publicado.
- Usar somente chave publishable/anon no navegador; chave pública não substitui RLS.
- Nunca salvar credenciais secretas em Git, arquivos publicados, logs, backups ou LocalStorage.
- Confirmar que a versão CDN escolhida é Supabase JS v2 e que o carregamento respeita os caminhos do site.

## 11. Plano de testes e critérios de aceite

### Preparação e banco

- [ ] Esquema, restrições e funções RPC aplicados no projeto Supabase correto.
- [ ] RLS habilitada em todas as tabelas expostas; usuário anônimo não lê nem altera dados.
- [ ] Contas de grupos distintos não leem nem alteram dados alheios, mesmo adulterando `group_id`.
- [ ] Entrada em grupo sem convite válido é rejeitada; códigos não são consultáveis por usuários externos.

### Autenticação e dados

- [ ] Cadastro/login/logout e sessão persistente funcionam; logout limpa a área privada.
- [ ] Usuário sem grupo consegue criar ou entrar por convite e só então acessa as ferramentas privadas.
- [ ] Materiais e embalagens atuais são carregados, criados, editados e removidos remotamente com erros visíveis.
- [ ] Edição em um dispositivo aparece em outro dispositivo autenticado no mesmo grupo.
- [ ] Edição remota não modifica o grupo de outro usuário e não mostra `Salvo` antes da confirmação.

### Migração e publicação

- [ ] Migração separa corretamente `MATERIAL` e `EMBALAGEM`, preserva IDs, preços e status, é confirmada e repetível sem duplicar.
- [ ] Dados remotos existentes não são substituídos silenciosamente; dados locais/backup permanecem após a migração.
- [ ] Nenhuma configuração inexistente é inferida ou importada como se fosse dado salvo.
- [ ] Testado em desktop, celular, servidor local HTTP e endereço estático publicado.
- [ ] Nenhuma chave secreta aparece nos arquivos entregues; URL e chave pública são as únicas configurações client-side.

### Eventos (somente se incluídos na Entrega C)

- [ ] Venda, linhas e redução de saldo são atômicas sob requisições simultâneas.
- [ ] Snapshot de preço promocional e nome do produto permanece no histórico.
- [ ] Importação/exportação existente continua válida e não é confundida com a migração de preços.
