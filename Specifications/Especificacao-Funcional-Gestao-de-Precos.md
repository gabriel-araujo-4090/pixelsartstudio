# Especificação Funcional — Gestão de Preços

> Documento complementar à [Especificação geral do Pixel's Art Studio](Pixels_Art_Studio_Especificacao_Completa.md).

## 4. Dados compartilhados e cadastro de preços

Materiais e embalagens serão considerados objetos de valor fixo. Cada item terá um preço unitário cadastrado, utilizado pelas ferramentas de cálculo.

O preço unitário é um dado cadastrado, não calculado pelo algoritmo de precificação. Para embalagens, o preço unitário inicial poderá ser derivado do preço de compra dividido pela quantidade adquirida.

### 4.1. Estrutura dos objetos

Cada item deverá possuir:

| Propriedade | Tipo | Descrição |
|---|---|---|
| id | String | Identificador único e estável |
| nome | String | Nome do item |
| precoUnitario | Number | Preço unitário cadastrado |
| categoria | String | MATERIAL ou EMBALAGEM |
| ativo | Boolean | Indica se o item está disponível |

Exemplo:

```json
{
  "id": "mat_001",
  "nome": "Hama Beads 2,5mm PB",
  "precoUnitario": 0.012495,
  "categoria": "MATERIAL",
  "ativo": true
}
```

O identificador não deverá mudar quando o nome ou o preço forem alterados.

### 4.2. Cadastro inicial de materiais

A aplicação deverá iniciar com os seguintes materiais:

| Material | Preço unitário |
|---|---:|
| Corrente Aço | R$ 0,56990 |
| Corrente Bolinhas | R$ 0,25030 |
| Argola 4mm | R$ 0,09895 |
| Hama Beads 5mm PB | R$ 0,03648 |
| Hama Beads 5mm Color | R$ 0,03648 |
| Hama Beads 2,5mm PB | R$ 0,012495 |
| Hama Beads 2,5mm Color | R$ 0,01299 |

Os valores deverão ser cadastrados com a precisão decimal original, sem arredondamento para duas casas decimais.

### 4.3. Cadastro inicial de embalagens

Os preços unitários deverão ser cadastrados a partir dos valores de compra e suas respectivas quantidades.

| Embalagem | Preço de compra | Unidades | Preço unitário |
|---|---:|---:|---:|
| Envelope A5 | R$ 152,02 | 250 | R$ 0,60808 |
| Envelope A4 | R$ 76,99 | 250 | R$ 0,30796 |
| Saquinho | R$ 13,30 | 200 | R$ 0,06650 |
| Caixa G (31x22x10) | R$ 72,12 | 25 | R$ 2,88480 |
| Caixa M (26x16x3) | R$ 140,25 | 100 | R$ 1,40250 |
| Lacre | R$ 32,48 | 100 | R$ 0,32480 |
| Plástico bolha | R$ 24,90 | 400 | R$ 0,06225 |
| Cartão de Visita | R$ 1,00 | 1 | R$ 1,00000 |

Os valores unitários deverão ser armazenados com precisão suficiente para evitar erros acumulados.


## 5. Gestão de Preços — Módulo 1: Precificação de chaveiros

### 5.1. Objetivo

Calcular o custo de produção de um chaveiro, considerando os materiais utilizados, o tempo de fabricação, o custo da mão de obra, a margem de lucro e a taxa da plataforma de venda.

**O cálculo de chaveiros não deverá incluir custos de embalagens.** O custo de embalagem será calculado no módulo de precificação de embalagens da Gestão de Preços.

### 5.2. Entradas do módulo

#### A. Materiais utilizados

A tela deverá disponibilizar uma lista dinâmica dos materiais ativos cadastrados.

Cada linha deverá conter:

| Campo | Descrição |
|---|---|
| Material | Seleção de um material cadastrado |
| Preço unitário | Obtido automaticamente do cadastro |
| Quantidade | Informada pelo usuário |
| Custo total | Calculado automaticamente |

O usuário deverá poder:

- Adicionar materiais à composição.
- Remover materiais da composição.
- Alterar quantidades.
- Consultar o preço unitário de cada material.
- Visualizar o custo individual e o custo total dos materiais.

O usuário não deverá precisar informar o preço unitário manualmente nessa tela.

#### B. Parâmetros de produção

| Campo | Valor inicial | Descrição |
|---|---:|---|
| Tempo de produção | 30 | Minutos necessários |
| Custo por minuto | R$ 0,10 | Custo da mão de obra |
| Margem de lucro | 30% | Percentual aplicado sobre o custo total |
| Taxa da plataforma | 0% | Percentual cobrado sobre a venda |

Os valores iniciais são exemplos e deverão ser editáveis.

### 5.3. Regras de cálculo

#### Etapa 1 — Custo individual dos materiais

Para cada material:

`Custo do material = Preço unitário × Quantidade utilizada`

#### Etapa 2 — Custo total dos materiais

`Custo total dos materiais = Soma dos custos individuais`

#### Etapa 3 — Custo da mão de obra

`Custo da mão de obra = Tempo de produção × Custo por minuto`

#### Etapa 4 — Custo total de produção

`Custo total de produção = Custo dos materiais + Custo da mão de obra`

#### Etapa 5 — Lucro

`Lucro = Custo total de produção × Margem de lucro`

A margem será aplicada sobre o custo total de produção. Não será utilizada a margem sobre o preço de venda.

#### Etapa 6 — Preço final

`Preço final = (Custo total de produção + Lucro) ÷ (1 - Taxa da plataforma)`

A taxa deverá ser informada em percentual e convertida para decimal antes do cálculo. Exemplo: 20% = 0,20.

#### Etapa 7 — Preço sugerido arredondado

O sistema deverá sugerir um preço comercial que termine em `,90`, sempre arredondando para cima.

Exemplos:

| Preço calculado | Preço sugerido |
|---:|---:|
| R$ 8,59 | R$ 8,90 |
| R$ 9,00 | R$ 9,90 |
| R$ 9,90 | R$ 9,90 |
| R$ 10,01 | R$ 10,90 |
| R$ 15,92 | R$ 16,90 |

Regra: selecionar o menor valor terminado em `,90` que seja maior ou igual ao preço final.

Uma implementação possível, considerando valores em reais, deverá tratar corretamente os limites e os valores que já terminem em ,90. Recomenda-se fazer essa operação em centavos inteiros para evitar imprecisão.

### 5.4. Resultado esperado

A tela deverá apresentar:

| Resultado | Descrição |
|---|---|
| Custo dos materiais | Soma dos materiais utilizados |
| Custo da mão de obra | Tempo × custo por minuto |
| Custo total de produção | Materiais + mão de obra |
| Lucro | Custo total × margem |
| Preço final | Valor considerando a taxa da plataforma |
| Preço sugerido | Valor comercial arredondado |

O resultado deverá ser atualizado automaticamente sempre que o usuário alterar uma quantidade ou parâmetro.

### 5.5. Exemplo de validação do algoritmo

Considerando:

| Material | Quantidade | Custo unitário |
|---|---:|---:|
| Corrente Bolinhas | 1 | R$ 0,25030 |
| Argola 4mm | 2 | R$ 0,09895 |
| Hama Beads 2,5mm PB | 46 | R$ 0,012495 |
| Hama Beads 2,5mm Color | 199 | R$ 0,01299 |

Resultado:

- Custo dos materiais: R$ 3,60798.
- Tempo: 30 minutos.
- Custo por minuto: R$ 0,10.
- Mão de obra: R$ 3,00.
- Custo total: R$ 6,60798.
- Margem: 30%.
- Lucro: R$ 1,982394.
- Taxa: 0%.

**Preço final esperado:** R$ 8,590374.  
**Preço sugerido:** R$ 8,90.


## 6. Gestão de Preços — Módulo 2: Precificação de embalagens

### 6.1. Objetivo

Calcular o custo total de embalagens utilizadas na preparação de um pedido.

Este módulo deverá manter seu cálculo independente do módulo de precificação de chaveiros. Não deverá aplicar margem de lucro, mão de obra ou taxa de plataforma.

Seu único objetivo será calcular o custo dos materiais de embalagem utilizados.

### 6.2. Entradas

A tela deverá disponibilizar uma lista dinâmica das embalagens ativas cadastradas.

| Campo | Descrição |
|---|---|
| Embalagem | Seleção de item cadastrado |
| Preço unitário | Recuperado automaticamente |
| Quantidade | Informada pelo usuário |
| Custo total | Calculado automaticamente |

O usuário deverá poder:

- Adicionar embalagens à composição.
- Remover embalagens.
- Alterar quantidades.
- Consultar preços unitários.
- Visualizar custos individuais.
- Visualizar o custo total.

### 6.3. Regras de cálculo

Para cada embalagem:

`Custo individual = Preço unitário × Quantidade`

Depois:

`Custo total da embalagem = Soma dos custos individuais`

### 6.4. Resultado esperado

Exemplo:

| Embalagem | Quantidade | Custo unitário | Custo total |
|---|---:|---:|---:|
| Envelope A5 | 1 | R$ 0,60808 | R$ 0,60808 |
| Saquinho | 1 | R$ 0,06650 | R$ 0,06650 |
| Lacre | 1 | R$ 0,32480 | R$ 0,32480 |
| Plástico bolha | 1 | R$ 0,06225 | R$ 0,06225 |

**Custo total esperado: R$ 1,06163.**

O valor deverá ser apresentado em moeda brasileira, com duas casas decimais na interface. O cálculo interno deverá preservar a precisão original.


## 7. Gestão de Preços — Módulo 3: Cadastro e manutenção de preços

### 7.1. Objetivo

Disponibilizar, dentro da Gestão de Preços, uma área administrativa simples para gerenciar os preços unitários de todos os itens utilizados pelos módulos de cálculo.

Este módulo será responsável por manter os cadastros atualizados.

### 7.2. Funcionalidades

A tela deverá permitir:

1. Consultar todos os materiais cadastrados.
2. Consultar todas as embalagens cadastradas.
3. Alterar preços unitários.
4. Cadastrar novos materiais.
5. Cadastrar novas embalagens.
6. Desativar itens que não são mais utilizados.
7. Reativar itens desativados.

### 7.3. Organização da tela

A interface deverá separar os itens por categoria.

#### Aba 1 — Materiais

| Material | Preço unitário | Status | Ação |
|---|---:|---|---|
| Corrente Aço | R$ 0,56990 | Ativo | Editar |
| Corrente Bolinhas | R$ 0,25030 | Ativo | Editar |
| Argola 4mm | R$ 0,09895 | Ativo | Editar |

#### Aba 2 — Embalagens

| Embalagem | Preço unitário | Status | Ação |
|---|---:|---|---|
| Envelope A5 | R$ 0,60808 | Ativo | Editar |
| Envelope A4 | R$ 0,30796 | Ativo | Editar |
| Saquinho | R$ 0,06650 | Ativo | Editar |

### 7.4. Regras de alteração

Ao selecionar a opção de editar, o usuário deverá conseguir alterar:

- Nome do item.
- Preço unitário.
- Status de ativação.

O identificador do item não deverá ser alterado.

Após salvar, a aplicação deverá atualizar o LocalStorage.

Os módulos de precificação deverão consultar os dados atualizados nos próximos cálculos.

Itens desativados não deverão aparecer nas listas de seleção dos módulos de precificação, mas deverão continuar disponíveis na área administrativa.

Não excluir definitivamente itens que já possam estar associados a composições ou registros anteriores.
