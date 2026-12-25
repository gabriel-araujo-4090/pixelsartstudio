# Arquitetura SQL dos dados da aplicação

> Documento de arquitetura para planejar as tabelas PostgreSQL/Supabase dos dados de negócio. Descreve entidades, campos, relações e responsabilidades, sem comandos SQL. Autenticação, usuários, grupos e associação de membros já existem e não são redefinidos aqui.

## 1. Escopo e princípios

O modelo descreve o destino de dados de negócio por etapas:

- Catálogo compartilhado de materiais e embalagens.
- Eventos e produtos acabados levados ao estoque de cada evento.
- Vendas, linhas vendidas e descontos aplicados por unidade.
- Isolamento por grupo e permissões de `owner` e `member`.

A próxima etapa migra materiais e embalagens. O modelo de eventos e vendas é conceitual e fica para uma etapa posterior; este documento não afirma que essas tabelas ou operações já existam no banco.

Todos os registros de negócio pertencem a um `group_id` existente. A aplicação obtém o grupo pela associação autenticada já implementada; não aceita um `group_id` recebido da interface como prova de autorização.

Todos os preços, valores unitários, descontos, subtotais e totais devem usar precisão decimal exata de até oito casas decimais. Tipo recomendado: `numeric(20,8)`. O frontend e a operação de gravação devem rejeitar mais de oito casas antes de converter ou persistir, sem arredondamento/truncamento silencioso.

Na interface, exibir no máximo oito casas decimais e omitir zeros não significativos à direita, mantendo ao menos duas casas na apresentação monetária usual: `R$ 1,20`, `R$ 0,01234567`. A formatação visual não altera o valor armazenado.

## 2. Visão das relações

```text
groups (existente)
├── materials
├── packaging
└── events
    ├── event_products
    └── event_sales
        └── event_sale_items
```

Materiais e embalagens são cadastros de custo compartilhados pelas telas de cálculo. Os produtos de eventos são produtos acabados e independentes desses catálogos: não precisam de chave estrangeira para `materials` ou `packaging`.

## 3. Tabelas

### 3.1. `materials`

Cadastro de itens da categoria material, compartilhado pelo grupo.

| Campo | Tipo conceitual | Obrigatório | Observação |
|---|---|---:|---|
| `id` | UUID | Sim | Chave primária. |
| `group_id` | UUID | Sim | Referência ao grupo existente. |
| `legacy_id` | Texto | Não | Identificador do cadastro local para migração; único por grupo quando preenchido. |
| `name` | Texto | Sim | Nome do material, não vazio. |
| `unit_price` | `numeric(20,8)` | Sim | Custo unitário, igual ou maior que zero. |
| `unit` | Texto | Não | Unidade já presente no DDL original; preservar na migração. |
| `notes` | Texto | Não | Observações já presentes no DDL original; preservar na migração. |
| `active` | Boolean | Sim | Define se aparece nas listas de cálculo. |
| `version` | Inteiro | Sim | Versão para controle otimista de concorrência; inicia em 1. |
| `created_at` | `timestamptz` | Sim | Criação do registro. |
| `updated_at` | `timestamptz` | Sim | Última alteração. |
| `updated_by` | UUID | Não | Usuário autenticado que realizou a última alteração; presente no DDL original. |

### 3.2. `packaging`

Cadastro de itens da categoria embalagem, com a mesma estrutura de `materials`.

| Campo | Tipo conceitual | Obrigatório | Observação |
|---|---|---:|---|
| `id` | UUID | Sim | Chave primária. |
| `group_id` | UUID | Sim | Referência ao grupo existente. |
| `legacy_id` | Texto | Não | Identificador do cadastro local para migração; único por grupo quando preenchido. |
| `name` | Texto | Sim | Nome da embalagem, não vazio. |
| `unit_price` | `numeric(20,8)` | Sim | Custo unitário, igual ou maior que zero. |
| `notes` | Texto | Não | Observações já presentes no DDL original; preservar na migração. |
| `active` | Boolean | Sim | Define se aparece nas listas de cálculo. |
| `version` | Inteiro | Sim | Versão para controle otimista de concorrência; inicia em 1. |
| `created_at` | `timestamptz` | Sim | Criação do registro. |
| `updated_at` | `timestamptz` | Sim | Última alteração. |
| `updated_by` | UUID | Não | Usuário autenticado que realizou a última alteração; presente no DDL original. |

Manter os catálogos em tabelas separadas corresponde às categorias e às consultas existentes no frontend. Considerar unicidade de `(group_id, legacy_id)` e índices por `group_id` e `active`. O DDL original já impõe `UNIQUE (group_id, name)` nas duas tabelas: preservar essa regra na migração atual; permitir nomes repetidos exigiria decisão de produto e remoção explícita da restrição. Assim, “manter ambos” durante a importação só é possível quando os nomes são distintos.

### 3.3. `pricing_settings` (tabela existente; edição adiada)

O DDL original define `id uuid`, `group_id uuid`, `setting_key text`, `setting_value jsonb`, `created_at`, `updated_at` e `updated_by`, com unicidade `(group_id, setting_key)`. Adicionar `version integer NOT NULL DEFAULT 1` para habilitar controle otimista quando a edição remota de configurações for implementada. Nenhum parâmetro de cálculo é atualmente persistido no LocalStorage, portanto não há configurações locais a migrar nesta etapa.

### 3.4. `events`

Representa cada evento em andamento ou concluído.

| Campo | Tipo conceitual | Obrigatório | Observação |
|---|---|---:|---|
| `id` | UUID | Sim | Chave primária do evento. |
| `group_id` | UUID | Sim | Referência ao grupo existente. |
| `event_date` | `date` | Não | Pode ser nula em evento em andamento; obrigatória para conclusão. |
| `status` | Texto restrito ou enum | Sim | Estados: `in_progress` e `completed`. |
| `completed_at` | `timestamptz` | Não | Nulo enquanto em andamento; preenchido ao concluir. |
| `created_at` | `timestamptz` | Sim | Criação do evento. |
| `updated_at` | `timestamptz` | Sim | Última alteração do evento. |

Restrições de estado: evento concluído precisa de `event_date` e `completed_at`; evento em andamento não tem `completed_at`. Deve haver no máximo um evento em andamento por grupo. A tela cria ou carrega o evento atual automaticamente.

Todos os eventos concluídos são retidos e apresentados pela aplicação, ordenados por `completed_at` decrescente. A aplicação não limita o histórico nem apaga eventos automaticamente.

### 3.5. `event_products`

Produtos acabados levados ao evento, independentes dos cadastros de materiais e embalagens.

| Campo | Tipo conceitual | Obrigatório | Observação |
|---|---|---:|---|
| `id` | UUID | Sim | Chave primária estável do produto no evento. |
| `group_id` | UUID | Sim | Grupo proprietário; deve corresponder ao grupo do evento. |
| `event_id` | UUID | Sim | Referência a `events`. |
| `name` | Texto | Sim | Nome do produto, não vazio. |
| `unit_price` | `numeric(20,8)` | Sim | Preço normal de venda por unidade, não negativo. |
| `initial_quantity` | Inteiro | Sim | Quantidade inicial ou importada. |
| `available_quantity` | Inteiro | Sim | Saldo atual; atualizado junto ao registro da venda. |
| `removed_at` | `timestamptz` | Não | Remoção lógica; produto removido deixa de aparecer no estoque, sem apagar venda. |
| `created_at` | `timestamptz` | Sim | Criação do produto. |
| `updated_at` | `timestamptz` | Sim | Última alteração do produto. |

As quantidades são inteiros não negativos e o saldo disponível pode superar a quantidade inicial quando houver reposição ou ajuste durante o evento. A quantidade vendida é derivada das linhas de venda relacionadas ao produto. O saldo disponível é armazenado para validação e atualização transacional. Nomes de produtos não removidos devem ser únicos dentro do evento, sem distinção entre maiúsculas/minúsculas ou espaços externos.

Remoção de produto e substituição de estoque por importação devem marcar produtos anteriores como removidos e criar novos IDs. Não reaplicar vendas antigas sobre os novos saldos.

### 3.6. `event_sales`

Cabeçalho de cada venda.

| Campo | Tipo conceitual | Obrigatório | Observação |
|---|---|---:|---|
| `id` | UUID | Sim | Chave primária da venda. |
| `group_id` | UUID | Sim | Grupo proprietário; deve corresponder ao evento. |
| `event_id` | UUID | Sim | Referência a `events`. |
| `sold_at` | `timestamptz` | Sim | Data e hora da venda. |
| `total` | `numeric(20,8)` | Sim | Soma dos subtotais; não negativo. |
| `created_at` | `timestamptz` | Sim | Data de registro. |

Cada venda tem uma ou mais linhas. O total deve ser calculado no banco a partir das linhas, não aceito como valor confiável enviado pelo navegador.

### 3.7. `event_sale_items`

Linhas de venda com snapshots imutáveis de produto e preço.

| Campo | Tipo conceitual | Obrigatório | Observação |
|---|---|---:|---|
| `id` | UUID | Sim | Chave primária da linha. |
| `group_id` | UUID | Sim | Grupo proprietário; deve corresponder à venda, produto e evento. |
| `event_id` | UUID | Sim | Evento da venda e do produto referenciado. |
| `sale_id` | UUID | Sim | Referência a `event_sales`. |
| `event_product_id` | UUID | Não | Referência ao produto de estoque; pode ser nula se a referência for removida por manutenção. |
| `product_name` | Texto | Sim | Snapshot do nome no momento da venda. |
| `quantity` | Inteiro | Sim | Quantidade vendida; maior que zero. |
| `list_unit_price` | `numeric(20,8)` | Sim | Snapshot do preço normal do estoque antes do desconto. |
| `sale_unit_price` | `numeric(20,8)` | Sim | Preço efetivamente cobrado por unidade. |
| `subtotal` | `numeric(20,8)` | Sim | `quantity × sale_unit_price`. |
| `created_at` | `timestamptz` | Sim | Criação da linha. |

O desconto unitário é derivado de `list_unit_price - sale_unit_price`; o desconto total da linha é essa diferença multiplicada por `quantity`. Não persistir uma cópia redundante do desconto. Validar `0 <= sale_unit_price <= list_unit_price`. Quando não houver desconto, `sale_unit_price` será igual a `list_unit_price`.

As referências da linha devem garantir que a venda e o produto pertençam ao mesmo evento e grupo. A remoção lógica do produto mantém o vínculo; se uma manutenção remover a linha do produto, os snapshots de nome e preço continuam preservados.

## 4. Precisão e integridade numérica

- Todos os campos de preço, desconto, subtotal e total usam `numeric(20,8)`.
- Catálogo, estoque, preço normal e preço com desconto não podem ser negativos.
- O preço com desconto não pode ultrapassar o preço normal registrado no estoque.
- Quantidades de estoque e vendas são inteiros; não usar casas decimais nelas.
- O frontend deve rejeitar campos de preço com mais de oito casas decimais antes de persistir, importar ou exportar.
- A gravação no banco deve validar a precisão antes da conversão numérica; não arredondar ou truncar entrada excedente silenciosamente.
- Subtotais e total são calculados com precisão decimal no banco durante a gravação da venda.
- Ao exibir valores, omitir zeros não significativos à direita e mostrar no máximo oito casas decimais.

Um campo decimal limitado a oito casas no banco não substitui a validação: algumas conversões numéricas arredondam valores excedentes. A validação deverá rejeitar a entrada com precisão superior antes dessa conversão.

## 5. Chaves, índices e integridade referencial

- `group_id` de todas as tabelas referencia o grupo existente.
- A PK `(group_id, user_id)` atualmente descrita para `group_members` não impede um usuário de participar de vários grupos. Como a aplicação exige exatamente um, o schema efetivo deve garantir unicidade de `user_id` após resolver possíveis associações duplicadas.
- `event_id` em estoque e vendas referencia o evento.
- A linha de venda referencia a venda e, quando presente, o produto do estoque.
- Relações de produtos, vendas e linhas devem impedir referências cruzadas entre grupos ou entre eventos.
- Garantir unicidade `(group_id, legacy_id)` em `materials` e `packaging` para relacionar registros importados; manter `legacy_id` nulo para registros remotos que não vieram da migração local.
- Criar índices para consultas por `group_id`; eventos por status/data de conclusão; estoque por evento e remoção; vendas por evento e data; linhas por venda e produto.
- Produtos removidos não são apagados fisicamente na operação normal, para preservar as referências das vendas.
- A limpeza de eventos é responsabilidade do banco; as relações dependentes devem permitir a limpeza integral dos dados associados sem deixar órfãos.

## 6. Permissões dos dados de negócio

Aplicar Row Level Security a todas as seis tabelas:

- `owner`: pode consultar, inserir, atualizar e remover dados do próprio grupo.
- `member`: pode consultar dados do próprio grupo; não pode inserir, atualizar nem remover.
- Nenhum papel pode acessar dados de outro grupo.

As políticas usam a associação de grupo e os papéis já existentes. Este documento não descreve tabelas nem fluxos de usuários, login, grupos ou associação.

## 7. Operações transacionais

O registro de uma venda deve ocorrer em uma única operação transacional do banco, acessada pela aplicação via RPC ou mecanismo equivalente. A operação deve:

1. Confirmar papel `owner`, grupo e evento em andamento.
2. Confirmar que cada produto pertence ao evento, está disponível e possui saldo suficiente.
3. Validar quantidades inteiras positivas, preço final entre zero e preço normal e no máximo oito casas decimais.
4. Bloquear os registros de estoque afetados contra vendas concorrentes.
5. Criar a venda e as linhas com snapshots do nome, preço normal e preço final.
6. Calcular subtotal e total no banco.
7. Atualizar os saldos disponíveis.
8. Confirmar todas as alterações em conjunto ou reverter tudo se alguma etapa falhar.

A aplicação não pode inserir a venda e reduzir estoque em solicitações independentes.

A conclusão do evento valida data e estado atual. Depois de concluído, o evento, seus produtos e suas vendas tornam-se somente leitura para a aplicação.

Para a migração idempotente do `localStorage`, o schema publicado recebe `legacy_id` opcional em `events` e `event_products`. `event_sales` recebe `request_id` e `request_payload` para que uma repetição causada por falha de rede não registre a mesma venda duas vezes.

## 8. Concorrência e sincronização do catálogo

Materiais, embalagens e configurações terão `version integer NOT NULL DEFAULT 1`. Um trigger de atualização incrementa a versão e define `updated_at` e `updated_by` com os dados da operação autenticada; a atribuição de `updated_by` em inserções também deve ser garantida pelo banco, não confiada ao payload do navegador. O cliente envia a versão que carregou junto ao filtro pelo ID; se nenhuma linha for atualizada, os dados mudaram em outro dispositivo. Nesse caso, preservar o remoto, informar o conflito e oferecer recarga; não reaplicar a edição automaticamente.

A atualização otimista continua necessária mesmo com Realtime. A etapa de catálogo deve assinar alterações de materiais e embalagens do grupo ativo e reconciliar a interface sem descartar uma edição pendente. O banco remoto é a fonte oficial; falha de rede significa que a alteração não foi salva, sem edição offline na primeira versão.

Na primeira migração: somente local oferece importação; somente remoto carrega do servidor; ambos exigem comparação antes de importar. Preservar o remoto por padrão, permitir substituição pelo local só com confirmação explícita e manter ambos apenas se respeitarem as restrições. Não apagar automaticamente o LocalStorage/backup nem importar novamente após a migração confirmada.

## 9. Compatibilidade com o DDL original

O DDL fornecido para materiais e embalagens usa `cost numeric(12,4)`, além de `unit` (materiais), `notes`, `updated_by` e unicidade por nome/grupo; ele não contém `unit_price`, `active`, `legacy_id` ou `version`. O destino usa `unit_price numeric(20,8)`, preserva `unit`, `notes` e `updated_by`, e adiciona os campos necessários para status, correlação de migração e concorrência. A conversão de `cost` para `unit_price` amplia a precisão e deve preservar os valores atuais sem manter duas colunas de preço concorrentes.

Essa definição é uma compatibilidade planejada, não uma confirmação do banco publicado. Antes de DDL de alteração, comparar colunas, restrições e políticas efetivas com o DDL original e adaptar a migração ao resultado.

## 10. Fora do escopo

- Usuários, autenticação, grupos e associação de membros: já existentes.
- Composições de materiais/chaveiros, composições de embalagens e resultados dos cálculos: não são persistidos pelas telas atuais.
- Valores de configurações de precificação: a tabela `pricing_settings` já existe e recebe `version` para concorrência futura, mas os campos da tela de chaveiros são temporários na implementação atual; não há valores locais a migrar nem edição de configurações nesta etapa.
- Comandos DDL, funções SQL e políticas executáveis: este documento descreve somente a arquitetura necessária para construí-los.
