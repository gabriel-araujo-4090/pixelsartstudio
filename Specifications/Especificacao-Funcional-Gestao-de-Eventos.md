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
3. Abrir **Nova venda** para registrar uma venda dos produtos disponíveis em um modal.
4. Importar produtos para o estoque ou exportar estoque e vendas.
5. Concluir o evento.

As alterações do evento em andamento deverão ser persistidas automaticamente no navegador.

### 2.2. Conclusão e histórico

- A data do evento será obrigatória para concluí-lo.
- A conclusão deverá exigir confirmação e salvar uma cópia dos dados do evento, incluindo data, estoque final e vendas.
- Eventos concluídos serão somente para consulta e exportação; não poderão ser alterados.
- A conclusão encerra o evento em andamento e disponibiliza a mesma tela para o próximo evento, sem exigir a criação explícita de um registro de evento.
- O histórico deverá manter os dois eventos concluídos mais recentes, ordenados pelo momento de conclusão. Ao concluir um terceiro evento, o mais antigo deverá ser removido do histórico.
- Um evento não poderá ser concluído sem data; se não houver produtos ou vendas, a conclusão ainda poderá ocorrer.

## 3. Estoque do evento

### 3.1. Dados do produto

Cada produto cadastrado no estoque do evento deverá possuir:

| Campo | Tipo | Descrição |
|---|---|---|
| id | String | Identificador interno estável do produto neste evento |
| nome | String | Nome do produto acabado levado para venda |
| precoUnitario | Number | Preço de venda por unidade, em reais |
| quantidadeInicial | Integer | Quantidade informada no cadastro/importação |
| quantidadeDisponivel | Integer | Saldo atual, reduzido pelas vendas registradas |

O formulário de cadastro deverá solicitar **nome, preço e quantidade**. `quantidadeInicial` e `quantidadeDisponivel` são mantidos internamente para possibilitar o controle do saldo. Na importação, o campo `quantidade` representa a quantidade disponível no momento da importação.

Produtos removidos do estoque não deverão apagar vendas já registradas. Cada venda deverá guardar uma cópia do nome e do preço praticado para manter o histórico independente do cadastro atual.

No cadastro da venda, cada linha poderá ter um preço promocional próprio, sem alterar o preço cadastrado no estoque. O preço final praticado deverá ser preservado na linha de venda e utilizado no subtotal e total.

O resumo de disponibilidade para iniciar uma venda deverá informar a soma das unidades disponíveis, além da quantidade de produtos com saldo; não deve confundir quantidade de tipos com total de unidades.

### 3.2. Operações e regras

- Permitir cadastrar, editar e remover produtos do estoque do evento em andamento.
- Exibir quantidade inicial, quantidade vendida e quantidade disponível.
- Ao editar a quantidade disponível, usar o valor informado como novo saldo atual.
- Não permitir nome vazio, preço negativo, quantidade negativa ou valores fracionários de unidades.
- Não permitir nomes duplicados no estoque do mesmo evento.
- Remover um produto do estoque não deverá remover suas linhas de venda.

## 4. Registro de vendas

O usuário deverá selecionar um ou mais produtos do estoque e informar a quantidade vendida. O preço unitário será preenchido com o preço atual do produto no estoque.

Cada linha de venda deverá preservar:

| Campo | Descrição |
|---|---|
| produtoId | Identificador do produto, quando ainda existir no estoque |
| nomeProduto | Nome no momento da venda |
| quantidade | Unidades vendidas |
| precoUnitario | Preço praticado no momento da venda |
| subtotal | Quantidade × preço unitário |

Cada registro deverá ter identificador, data e hora, suas linhas de produto e o total calculado. O preço e o nome registrados na venda não deverão mudar quando o produto for editado ou removido posteriormente.

Regras:

- A quantidade vendida deverá ser um inteiro maior que zero.
- Não permitir venda superior à quantidade disponível.
- Após salvar a venda, reduzir imediatamente o saldo disponível.
- Não permitir registrar vendas em eventos concluídos.
- Se a importação substituir o estoque durante um evento, os registros de venda permanecerão inalterados. Os produtos importados recebem novos identificadores; suas quantidades tornam-se os novos saldos disponíveis, sem reaplicar vendas anteriores. As vendas anteriores continuam no histórico do evento com os dados capturados na ocasião.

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
- `precoUnitario`: número maior ou igual a zero.
- `quantidade`: número inteiro maior ou igual a zero; nos arquivos de estoque exportados, utilizar `quantidadeDisponivel` como o novo saldo.
- Não aceitar nomes duplicados no mesmo arquivo.
- Gerar identificadores internos para os produtos importados.

#### Arquivo CSV

- Codificação UTF-8, preferencialmente com BOM para compatibilidade com planilhas.
- Delimitador de campos: ponto e vírgula.
- Aceitar o cabeçalho de modelo `nome;precoUnitario;quantidade` ou o cabeçalho de estoque exportado `nome;precoUnitario;quantidadeInicial;quantidadeVendida;quantidadeDisponivel`. No segundo formato, importar `quantidadeDisponivel` como saldo atual.
- Preços expressos em reais sem símbolo de moeda, aceitando vírgula decimal; quantidades em números inteiros.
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
| Vendas | `idVenda;dataHora;nomeProduto;quantidade;precoUnitario;subtotal` | Uma linha por produto vendido; `idVenda` e `dataHora` se repetem quando uma venda contém mais de um produto |

Preços em CSV deverão usar vírgula decimal e não incluir símbolo de moeda. `dataHora` deverá usar formato ISO 8601.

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
          "precoUnitario": 15.9,
          "subtotal": 47.7
        }
      ],
      "total": 47.7
    }
  ]
}
```

A exportação não deverá alterar os dados armazenados. Erros de leitura, validação ou geração do arquivo deverão ser apresentados claramente.

## 6. Persistência e privacidade

Os dados do evento em andamento e do histórico serão armazenados no LocalStorage, no navegador e na origem em que a aplicação estiver aberta. Não haverá envio dos dados a servidores ou serviços externos. As limitações e regras técnicas de persistência estão detalhadas na [Especificação Técnica e de Arquitetura](Especificacao-Tecnica-e-Arquitetura.md).
