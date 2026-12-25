# Especificação Funcional — Gestão de Eventos

> Documento complementar à [Especificação geral do Pixel's Art Studio](Pixels_Art_Studio_Especificacao_Completa.md).

## 1. Objetivo

A Gestão de Eventos permite organizar o estoque levado a um evento, registrar as vendas realizadas e consultar ou exportar os dados. A aplicação terá uma tela fixa reutilizada em cada evento; o usuário não criará eventos por meio de um formulário de cadastro.

Esta ferramenta é independente da Gestão de Preços. O usuário informa o preço de venda de cada produto no estoque do evento; não é necessário vincular o produto aos cadastros de materiais, embalagens ou cálculos da Gestão de Preços.

## 2. Ciclo do evento

### 2.1. Evento em andamento

Ao acessar a tela, a aplicação deverá carregar o evento em andamento, caso exista, ou apresentar um novo evento em branco. O usuário poderá:

1. Informar ou alterar a data do evento.
2. Cadastrar, editar e remover produtos do estoque.
3. Acionar o botão rosa **Salvar estoque** para enviar ao banco de dados as alterações pendentes do estoque do evento atual.
4. Abrir **Nova venda** para registrar uma venda dos produtos disponíveis em um modal e reverter vendas já registradas.
5. Importar produtos para o estoque ou exportar estoque e vendas.
6. Concluir o evento.

As alterações do evento em andamento deverão ser preservadas automaticamente no navegador. As alterações de estoque somente serão enviadas ao banco de dados quando o usuário acionar **Salvar estoque**.

### 2.2. Conclusão e histórico

- A data do evento será obrigatória para concluí-lo.
- A conclusão deverá exigir confirmação e salvar uma cópia dos dados do evento, incluindo data, estoque final e vendas.
- Eventos concluídos serão somente para consulta e exportação; não poderão ser alterados.
- A conclusão encerra o evento em andamento e disponibiliza a mesma tela para o próximo evento, sem exigir a criação explícita de um registro de evento.
- O banco de dados será responsável por qualquer limpeza ou retenção de eventos. A aplicação não limitará a quantidade de eventos consultados, não excluirá eventos antigos e deverá apresentar todos os eventos concluídos retornados pelo banco, ordenados do mais recente para o mais antigo.
- Um evento não poderá ser concluído sem data; se não houver produtos ou vendas, a conclusão ainda poderá ocorrer.

## 3. Estoque do evento

### 3.1. Dados do produto

Cada produto cadastrado no estoque do evento deverá possuir:

| Campo | Tipo | Descrição |
|---|---|---|
| id | String | Identificador interno estável do produto neste evento |
| nome | String | Nome do produto acabado levado para venda |
| precoUnitario | Decimal | Preço de venda por unidade, em reais, com no máximo oito casas decimais |
| quantidadeInicial | Integer | Quantidade informada no cadastro/importação |
| quantidadeDisponivel | Integer | Saldo atual, reduzido pelas vendas registradas |

O formulário de cadastro deverá solicitar **nome, preço e quantidade**. `quantidadeInicial` e `quantidadeDisponivel` são mantidos internamente para possibilitar o controle do saldo. Na importação, o campo `quantidade` representa a quantidade disponível no momento da importação.

Produtos removidos do estoque não deverão apagar vendas já registradas. Cada venda deverá guardar uma cópia do nome e do preço praticado para manter o histórico independente do cadastro atual.

No cadastro da venda, cada linha poderá ter um preço promocional próprio, sem alterar o preço cadastrado no estoque. O preço final praticado deverá ser preservado na linha de venda e utilizado no subtotal e total.

O resumo de disponibilidade para iniciar uma venda deverá informar a soma das unidades disponíveis, além da quantidade de produtos com saldo; não deve confundir quantidade de tipos com total de unidades.

### 3.2. Operações e regras

- Permitir cadastrar, editar e remover produtos do estoque do evento em andamento.
- Disponibilizar o botão rosa **Salvar estoque**. Inclusões, edições e remoções deverão permanecer pendentes e não alterar o banco de dados até que o usuário acione esse botão.
- Ao acionar **Salvar estoque**, enviar as alterações pendentes do estoque do evento atual ao banco de dados. Em caso de falha, informar o erro e preservar as alterações pendentes para nova tentativa; não apresentar sucesso antes da confirmação do banco.
- Exibir quantidade inicial, quantidade vendida e quantidade disponível.
- Ao editar a quantidade disponível, usar o valor informado como novo saldo atual. O saldo pode ser aumentado acima da quantidade inicial para registrar reposições ou ajustes durante o evento.
- Não permitir nome vazio, preço negativo, preço com mais de oito casas decimais, quantidade negativa ou valores fracionários de unidades.
- Não permitir nomes duplicados no estoque do mesmo evento.
- Remover um produto do estoque não deverá remover suas linhas de venda.

## 4. Registro de vendas

O usuário deverá selecionar um ou mais produtos do estoque e informar a quantidade vendida. O preço unitário será preenchido com o preço atual do produto no estoque.

Cada produto selecionado deverá ter um botão logo abaixo da linha para adicionar um preço com desconto. Ao acioná-lo, a interface exibirá um campo para informar o preço final por unidade naquela venda. O desconto é um valor unitário, não um percentual, e não altera o preço do produto no estoque. O campo poderá ser limpo para voltar ao preço normal.

Cada linha de venda deverá preservar:

| Campo | Descrição |
|---|---|
| produtoId | Identificador do produto, quando ainda existir no estoque |
| nomeProduto | Nome no momento da venda |
| quantidade | Unidades vendidas |
| precoUnitarioOriginal | Preço do produto no estoque no momento da venda |
| precoUnitario | Preço final cobrado por unidade; igual ao preço original quando não houver desconto |
| subtotal | Quantidade × preço final por unidade |

Cada registro deverá ter identificador, data e hora, suas linhas de produto e o total calculado. O preço original, o preço final e o nome registrados na venda não deverão mudar quando o produto for editado ou removido posteriormente. O desconto unitário poderá ser calculado como `precoUnitarioOriginal - precoUnitario`; o desconto total da linha será essa diferença multiplicada pela quantidade.

Regras:

- A quantidade vendida deverá ser um inteiro maior que zero.
- Não permitir venda superior à quantidade disponível.
- O preço final unitário deverá ser maior ou igual a zero e menor ou igual ao preço original do produto.
- Preços, descontos, subtotais e totais deverão aceitar no máximo oito casas decimais. O frontend deverá validar esse limite antes de salvar, sem arredondar ou truncar valores com precisão superior.
- Na apresentação de preços, exibir até oito casas decimais e omitir zeros não significativos à direita, mantendo ao menos duas casas na apresentação monetária usual (por exemplo, `R$ 1,20` e `R$ 0,01234567`).
- Após salvar a venda, reduzir imediatamente o saldo disponível.
- Disponibilizar uma ação **Reverter venda** para cada venda registrada. Após confirmação, a reversão deverá cancelar a venda e restaurar ao estoque as quantidades correspondentes, sem apagar os dados da venda original. A reversão e a restauração do estoque deverão ser atômicas e não poderão ser feitas em eventos concluídos.
- Não permitir registrar vendas em eventos concluídos.
- Se a importação substituir o estoque durante um evento, os registros de venda permanecerão inalterados. Os produtos importados recebem novos identificadores; suas quantidades tornam-se os novos saldos disponíveis, sem reaplicar vendas anteriores. As vendas anteriores continuam no histórico do evento com os dados capturados na ocasião.
- A gravação da venda, de suas linhas e da redução de estoque deverá ser atômica: se qualquer validação ou gravação falhar, nenhuma parte da operação deverá ser persistida.

## 5. Importação e exportação

### 5.1. Menus

A tela deverá apresentar ações separadas:

- **Importar** → **CSV** ou **JSON**.
- **Exportar** → **CSV** ou **JSON**.

Os menus deverão funcionar com mouse, toque e teclado. A exportação estará disponível para o evento em andamento e para cada evento concluído retido.

### 5.2. Importação de estoque

A importação serve para carregar ou substituir a lista de produtos do estoque do evento em andamento; ela não importa nem altera vendas.

Antes de substituir o estoque existente, solicitar confirmação explícita. Validar o arquivo inteiro antes de gravar qualquer alteração. Se o formato, os campos ou algum registro forem inválidos, informar o erro e preservar o estoque atual.

Requisitos comuns:

- `nome`: texto obrigatório e não vazio.
- `precoUnitario`: número maior ou igual a zero, com no máximo oito casas decimais.
- `quantidade`: número inteiro maior ou igual a zero; nos arquivos de estoque exportados, utilizar `quantidadeDisponivel` como o novo saldo.
- Não aceitar nomes duplicados no mesmo arquivo.
- Gerar identificadores internos para os produtos importados.

#### Arquivo CSV

- Codificação UTF-8, preferencialmente com BOM para compatibilidade com planilhas.
- Delimitador de campos: ponto e vírgula.
- Aceitar o cabeçalho de modelo `nome;precoUnitario;quantidade` ou o cabeçalho de estoque exportado `nome;precoUnitario;quantidadeInicial;quantidadeVendida;quantidadeDisponivel`. No segundo formato, importar `quantidadeDisponivel` como saldo atual.
- Preços expressos em reais sem símbolo de moeda, aceitando vírgula decimal e no máximo oito casas decimais; quantidades em números inteiros.
- Aplicar escape CSV padrão a campos que contenham delimitadores, aspas ou quebras de linha.

Exemplo:

```csv
nome;precoUnitario;quantidade
Chaveiro flor;15,90;12
Chaveiro estrela;12,50;8
```

#### Arquivo JSON

O arquivo deverá conter um objeto com `schemaVersion` igual a `1` e uma lista `produtos`. Aceitar o formato de modelo abaixo ou um arquivo de estoque exportado com `tipo: "estoque-evento"`, usando `quantidadeDisponivel` como novo saldo. Arquivos de vendas não são aceitos para importação de estoque.

```json
{
  "schemaVersion": 1,
  "produtos": [
    {
      "nome": "Chaveiro flor",
      "precoUnitario": 15.9,
      "quantidade": 12
    }
  ]
}
```

### 5.3. Exportação

Após escolher o formato, o usuário deverá poder selecionar o evento e os dados a exportar:

- **Estoque:** lista de produtos com nome, preço unitário, quantidade inicial, quantidade vendida e quantidade disponível.
- **Vendas:** registros e linhas de venda, incluindo identificador, data/hora, produto, quantidade, preço unitário e subtotal.

Para CSV, usar UTF-8 com BOM, delimitador ponto e vírgula e escape CSV padrão:

| Exportação | Cabeçalho | Granularidade |
|---|---|---|
| Estoque | `nome;precoUnitario;quantidadeInicial;quantidadeVendida;quantidadeDisponivel` | Uma linha por produto |
| Vendas | `idVenda;dataHora;nomeProduto;quantidade;precoUnitarioOriginal;precoUnitario;subtotal` | Uma linha por produto vendido; `idVenda` e `dataHora` se repetem quando uma venda contém mais de um produto |

Preços em CSV deverão usar vírgula decimal, aceitar no máximo oito casas decimais e não incluir símbolo de moeda. `precoUnitario` representa o preço final cobrado; `precoUnitarioOriginal` representa o preço do estoque antes do desconto. `dataHora` deverá usar formato ISO 8601.

Para JSON, o objeto exportado deverá conter `schemaVersion: 1`, `tipo` (`estoque-evento` ou `vendas-evento`), `evento` com `id` e `data`, e a lista correspondente (`produtos` ou `vendas`). A exportação de vendas deverá preservar as linhas e totais registrados; a de estoque deverá conter as quantidades inicial, vendida e disponível.

Exemplos das estruturas exportadas:

```json
{
  "schemaVersion": 1,
  "tipo": "estoque-evento",
  "evento": {
    "id": "evt_001",
    "data": "2026-12-20"
  },
  "produtos": [
    {
      "nome": "Chaveiro flor",
      "precoUnitario": 15.9,
      "quantidadeInicial": 12,
      "quantidadeVendida": 3,
      "quantidadeDisponivel": 9
    }
  ]
}
```

```json
{
  "schemaVersion": 1,
  "tipo": "vendas-evento",
  "evento": {
    "id": "evt_001",
    "data": "2026-12-20"
  },
  "vendas": [
    {
      "idVenda": "venda_001",
      "dataHora": "2026-12-20T14:00:00-03:00",
      "itens": [
        {
          "nomeProduto": "Chaveiro flor",
          "quantidade": 3,
          "precoUnitarioOriginal": 15.9,
          "precoUnitario": 14.5,
          "subtotal": 43.5
        }
      ],
      "total": 43.5
    }
  ]
}
```

A exportação não deverá alterar os dados armazenados. Erros de leitura, validação ou geração do arquivo deverão ser apresentados claramente.

Em vendas exportadas, `precoUnitario` é o valor efetivamente cobrado e `precoUnitarioOriginal` é o preço antes do desconto. Para uma venda sem desconto, os valores são iguais. O subtotal e o total sempre usam o preço efetivamente cobrado.

## 6. Persistência e privacidade

**Persistência online:** eventos, estoque e vendas são armazenados nas tabelas relacionais do Supabase e compartilhados por `group_id`. Proprietários podem alterar; membros podem consultar. Alterações de estoque só são enviadas ao banco ao acionar **Salvar estoque**. O registro de venda usa uma RPC transacional para gravar snapshots e reduzir o estoque atomicamente; a reversão de venda também deverá ser transacional e restaurar as quantidades sem apagar o registro original. O histórico remoto apresenta todos os eventos concluídos, sem a limitação local de dois.

**-hotfix- temporário; remover após a recuperação/migração dos dados locais:** Disponibilizar no topo de todas as telas os botões **migração - Exportar Dados do Navegador**, **Importar Dados do Navegador** e **Limpar Dados Locais**. A exportação baixa em JSON os cadastros e eventos que existirem no `localStorage`. A importação deverá exigir sessão autenticada de proprietária, validar os dados, pedir confirmação, restaurá-los localmente e migrar os registros ausentes para o grupo no Supabase sem sobrescrever dados remotos existentes. Sem sessão de proprietária, rejeitar a importação sem alterar dados locais ou remotos. Um evento remoto em andamento só poderá ser substituído se estiver completamente vazio (sem data, estoque ou vendas). A limpeza deverá pedir confirmação e remover somente `pixelsArtStudio.items.v1` e `pixelsArtStudio.events.v1`, nunca a sessão de autenticação; orientar o usuário a exportar e verificar a migração remota antes de limpar. O backup não deverá incluir dados de autenticação ou tokens de sessão.

Os dados locais anteriores são mantidos no navegador. A migração exige confirmação e não sobrescreve registros remotos existentes; um evento remoto em andamento completamente vazio pode ser substituído pelo snapshot local. A migração SQL aditiva está em `supabase/migration_events_online.sql` e deve ser aplicada antes de publicar o frontend. A exportação/importação CSV/JSON de estoque continua sendo operação de arquivo, separada da migração geral. Tabelas, campos, precisão, relações, permissões e operação transacional estão descritos em [Arquitetura SQL dos dados da aplicação](Arquitetura-SQL-Dados-da-Aplicacao.md).
