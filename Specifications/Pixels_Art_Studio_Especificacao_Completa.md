# Pixel's Art Studio
## Especificação Funcional, Técnica e de UX/UI

**Versão:** 1.1  
**Tipo de aplicação:** Aplicação web responsiva, executada no navegador  
**Tecnologias:** HTML5, CSS3 e JavaScript puro (Vanilla JS)  
**Persistência:** LocalStorage  
**Idioma:** Português (Brasil)  
**Nome oficial:** Pixel's Art Studio

---

# 1. Objetivo do projeto

Desenvolver uma ferramenta web local para auxiliar no cálculo de custos e precificação de produtos artesanais, inicialmente voltada à produção de chaveiros de Hama Beads.

A aplicação deverá disponibilizar três ferramentas independentes, acessíveis por uma página inicial:

1. **Precificação de chaveiros:** calcula o custo de produção, mão de obra, lucro e preço de venda sugerido.
2. **Precificação de embalagens:** calcula o custo total das embalagens utilizadas em um pedido ou produto.
3. **Alterar preços de materiais:** permite consultar, cadastrar, editar e atualizar os preços unitários dos materiais e das embalagens utilizados nas outras ferramentas.

A aplicação deverá funcionar inteiramente no navegador, sem necessidade de backend, banco de dados externo ou conexão com a internet para suas funcionalidades principais.

# 2. Tecnologias e restrições técnicas

A implementação deverá utilizar exclusivamente tecnologias executáveis diretamente pelo navegador.

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização e responsividade |
| JavaScript ES6+ | Regras de negócio e interações |
| LocalStorage | Persistência local dos dados |
| JSON | Estrutura dos dados armazenados e backup |

## 2.1. Restrições

- Não utilizar Java, Python, PHP ou outras linguagens executadas em servidor.
- Não utilizar banco de dados externo.
- Não utilizar APIs externas.
- Não depender de serviços em nuvem.
- Não exigir instalação de dependências para executar a aplicação.
- Não utilizar frameworks JavaScript como React, Angular ou Vue.
- A aplicação deverá funcionar sem internet depois de disponibilizados os arquivos e recursos locais.
- Fontes, ícones e demais recursos necessários deverão estar armazenados localmente, evitando dependência de CDNs.

## 2.2. Compatibilidade web e mobile

A aplicação será uma aplicação web responsiva, não um aplicativo nativo.

Deverá funcionar em navegadores modernos de computadores, tablets e smartphones, incluindo:

- Google Chrome em Windows, macOS e Android.
- Microsoft Edge em Windows e outros sistemas compatíveis.
- Safari em macOS e iOS.
- Firefox em computadores e Android, quando disponível.

A mesma base de HTML, CSS e JavaScript deverá atender a todos esses dispositivos. Não deverá existir uma versão separada para celular.

A interface deverá se adaptar à largura e à orientação da tela. Os controles deverão funcionar tanto com mouse quanto com toque.

### 2.2.1. Forma recomendada de execução

Embora a aplicação não precise de backend, recomenda-se disponibilizar os arquivos por meio de um servidor HTTP estático, inclusive quando executado na rede local ou no próprio computador.

Evitar depender da abertura direta de arquivos `file://`, pois o comportamento de armazenamento e carregamento de recursos locais pode variar entre navegadores.

O servidor estático não executará regras de negócio nem armazenará dados: HTML, CSS e JavaScript continuarão sendo executados pelo navegador.

### 2.2.2. Limites do armazenamento local

O LocalStorage pertence à origem do site e ao perfil do navegador. Portanto:

- Os dados não serão compartilhados automaticamente entre dispositivos.
- Os dados não serão compartilhados automaticamente entre navegadores diferentes.
- Limpar os dados do site poderá apagar os cadastros.
- O backup e a restauração em JSON deverão ser disponibilizados para transferência manual dos dados.

# 3. Arquitetura da aplicação

A aplicação deverá possuir uma página inicial e três ferramentas.

```text
PIXEL'S ART STUDIO
│
├── Página Inicial
│   ├── Precificação de Chaveiros
│   ├── Precificação de Embalagens
│   └── Alterar Preços de Materiais
│
├── Dados Compartilhados
│   ├── Cadastro de Materiais
│   └── Cadastro de Embalagens
│
└── Persistência
    └── LocalStorage
```

As três ferramentas deverão ser independentes em relação às suas regras de cálculo. Entretanto, compartilharão os cadastros de materiais e embalagens.

Uma alteração de preço realizada na terceira ferramenta deverá refletir nos próximos cálculos das duas primeiras.

## 3.1. Estrutura sugerida de arquivos

```text
pixels-art-studio/
│
├── index.html
│
├── pages/
│   ├── chaveiros.html
│   ├── embalagens.html
│   └── materiais.html
│
├── css/
│   ├── style.css
│   └── components.css
│
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── materials.js
│   ├── packaging.js
│   ├── keychain-pricing.js
│   └── packaging-pricing.js
│
├── data/
│   └── initial-data.js
│
└── assets/
    ├── icons/
    └── fonts/
```

A estrutura é uma sugestão. Os desenvolvedores poderão adaptá-la, desde que mantenham a separação de responsabilidades.

# 4. Dados compartilhados e cadastro de preços

Materiais e embalagens serão considerados objetos de valor fixo. Cada item terá um preço unitário cadastrado, utilizado pelas ferramentas de cálculo.

O preço unitário é um dado cadastrado, não calculado pelo algoritmo de precificação. Para embalagens, o preço unitário inicial poderá ser derivado do preço de compra dividido pela quantidade adquirida.

## 4.1. Estrutura dos objetos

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

## 4.2. Cadastro inicial de materiais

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

## 4.3. Cadastro inicial de embalagens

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

# 5. Ferramenta 1 — Precificação de chaveiros

## 5.1. Objetivo

Calcular o custo de produção de um chaveiro, considerando os materiais utilizados, o tempo de fabricação, o custo da mão de obra, a margem de lucro e a taxa da plataforma de venda.

**O cálculo de chaveiros não deverá incluir custos de embalagens.** A embalagem será calculada exclusivamente pela segunda ferramenta.

## 5.2. Entradas da ferramenta

### A. Materiais utilizados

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

### B. Parâmetros de produção

| Campo | Valor inicial | Descrição |
|---|---:|---|
| Tempo de produção | 30 | Minutos necessários |
| Custo por minuto | R$ 0,10 | Custo da mão de obra |
| Margem de lucro | 30% | Percentual aplicado sobre o custo total |
| Taxa da plataforma | 0% | Percentual cobrado sobre a venda |

Os valores iniciais são exemplos e deverão ser editáveis.

## 5.3. Regras de cálculo

### Etapa 1 — Custo individual dos materiais

Para cada material:

`Custo do material = Preço unitário × Quantidade utilizada`

### Etapa 2 — Custo total dos materiais

`Custo total dos materiais = Soma dos custos individuais`

### Etapa 3 — Custo da mão de obra

`Custo da mão de obra = Tempo de produção × Custo por minuto`

### Etapa 4 — Custo total de produção

`Custo total de produção = Custo dos materiais + Custo da mão de obra`

### Etapa 5 — Lucro

`Lucro = Custo total de produção × Margem de lucro`

A margem será aplicada sobre o custo total de produção. Não será utilizada a margem sobre o preço de venda.

### Etapa 6 — Preço final

`Preço final = (Custo total de produção + Lucro) ÷ (1 - Taxa da plataforma)`

A taxa deverá ser informada em percentual e convertida para decimal antes do cálculo. Exemplo: 20% = 0,20.

### Etapa 7 — Preço sugerido arredondado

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

## 5.4. Resultado esperado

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

## 5.5. Exemplo de validação do algoritmo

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

# 6. Ferramenta 2 — Precificação de embalagens

## 6.1. Objetivo

Calcular o custo total de embalagens utilizadas na preparação de um pedido.

Essa ferramenta deverá funcionar de maneira independente da precificação dos chaveiros. Não deverá aplicar margem de lucro, mão de obra ou taxa de plataforma.

Seu único objetivo será calcular o custo dos materiais de embalagem utilizados.

## 6.2. Entradas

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

## 6.3. Regras de cálculo

Para cada embalagem:

`Custo individual = Preço unitário × Quantidade`

Depois:

`Custo total da embalagem = Soma dos custos individuais`

## 6.4. Resultado esperado

Exemplo:

| Embalagem | Quantidade | Custo unitário | Custo total |
|---|---:|---:|---:|
| Envelope A5 | 1 | R$ 0,60808 | R$ 0,60808 |
| Saquinho | 1 | R$ 0,06650 | R$ 0,06650 |
| Lacre | 1 | R$ 0,32480 | R$ 0,32480 |
| Plástico bolha | 1 | R$ 0,06225 | R$ 0,06225 |

**Custo total esperado: R$ 1,06163.**

O valor deverá ser apresentado em moeda brasileira, com duas casas decimais na interface. O cálculo interno deverá preservar a precisão original.

# 7. Ferramenta 3 — Alterar preços de materiais

## 7.1. Objetivo

Disponibilizar uma área administrativa simples para gerenciar os preços unitários de todos os itens utilizados pelas ferramentas.

Essa ferramenta será responsável por manter os cadastros atualizados.

## 7.2. Funcionalidades

A tela deverá permitir:

1. Consultar todos os materiais cadastrados.
2. Consultar todas as embalagens cadastradas.
3. Alterar preços unitários.
4. Cadastrar novos materiais.
5. Cadastrar novas embalagens.
6. Desativar itens que não são mais utilizados.
7. Reativar itens desativados.

## 7.3. Organização da tela

A interface deverá separar os itens por categoria.

### Aba 1 — Materiais

| Material | Preço unitário | Status | Ação |
|---|---:|---|---|
| Corrente Aço | R$ 0,56990 | Ativo | Editar |
| Corrente Bolinhas | R$ 0,25030 | Ativo | Editar |
| Argola 4mm | R$ 0,09895 | Ativo | Editar |

### Aba 2 — Embalagens

| Embalagem | Preço unitário | Status | Ação |
|---|---:|---|---|
| Envelope A5 | R$ 0,60808 | Ativo | Editar |
| Envelope A4 | R$ 0,30796 | Ativo | Editar |
| Saquinho | R$ 0,06650 | Ativo | Editar |

## 7.4. Regras de alteração

Ao selecionar a opção de editar, o usuário deverá conseguir alterar:

- Nome do item.
- Preço unitário.
- Status de ativação.

O identificador do item não deverá ser alterado.

Após salvar, a aplicação deverá atualizar o LocalStorage.

As ferramentas de precificação deverão consultar os dados atualizados nos próximos cálculos.

Itens desativados não deverão aparecer nas listas de seleção das ferramentas de precificação, mas deverão continuar disponíveis na área administrativa.

Não excluir definitivamente itens que já possam estar associados a composições ou registros anteriores.

# 8. Persistência dos dados

## 8.1. Tecnologia

Utilizar exclusivamente LocalStorage para armazenar os dados da aplicação.

Não deverá existir comunicação com servidores externos.

## 8.2. Estrutura de armazenamento sugerida

Utilizar chaves independentes:

```javascript
localStorage.setItem(
    "pixels_art_studio_materials",
    JSON.stringify(materiais)
);

localStorage.setItem(
    "pixels_art_studio_packaging",
    JSON.stringify(embalagens)
);
```

Também poderá ser utilizada uma chave para configurações gerais.

## 8.3. Carregamento inicial

Ao abrir a aplicação:

1. Verificar se existem dados armazenados.
2. Caso existam, carregar os dados salvos.
3. Caso não existam, inicializar os cadastros com os valores padrão definidos nesta especificação.
4. Disponibilizar os dados para as ferramentas.

A inicialização não deverá sobrescrever cadastros existentes.

## 8.4. Alterações

Toda alteração de preço, cadastro ou status deverá ser persistida automaticamente após a confirmação do usuário.

Ao navegar entre as ferramentas, os dados deverão permanecer disponíveis.

## 8.5. Backup e restauração

Recomenda-se disponibilizar, na ferramenta administrativa:

- Exportar cadastros para arquivo JSON.
- Importar cadastros de um arquivo JSON.
- Restaurar os dados iniciais.

Antes de importar ou restaurar dados, solicitar confirmação do usuário.

A importação deverá validar a estrutura do arquivo antes de substituir os dados existentes.

A restauração deverá ser uma ação explícita, nunca automática.

# 9. Interface e experiência do usuário

## 9.1. Página inicial

A página inicial deverá apresentar o nome **Pixel's Art Studio** e três opções de navegação.

Cada opção deverá possuir um título e uma breve descrição.

**Opção 1 — Precificação de Chaveiros**  
Descrição: calcule custos de materiais, mão de obra, lucro e preço sugerido.

**Opção 2 — Precificação de Embalagens**  
Descrição: calcule o custo total das embalagens utilizadas.

**Opção 3 — Alterar Preços de Materiais**  
Descrição: gerencie os preços unitários dos materiais e das embalagens.

## 9.2. Navegação

Todas as ferramentas deverão possuir uma opção de retorno à página inicial.

A navegação deverá ser simples e consistente.

## 9.3. Formatação

- Idioma: português brasileiro.
- Moeda: BRL (R$).
- Separador decimal: vírgula.
- Separador de milhares: ponto.
- Percentuais apresentados com símbolo %.
- Campos numéricos deverão aceitar valores decimais.

## 9.4. Responsividade

A aplicação deverá funcionar em computadores, tablets e smartphones.

A interface deverá adaptar tabelas e campos para telas menores. Nenhuma funcionalidade deverá depender exclusivamente de interações com mouse.

# 10. Regras gerais de validação

Todos os cálculos deverão possuir validações para impedir resultados incorretos.

| Campo | Regra |
|---|---|
| Preço unitário | Não pode ser negativo |
| Quantidade | Deve ser maior ou igual a zero |
| Tempo de produção | Não pode ser negativo |
| Custo por minuto | Não pode ser negativo |
| Margem de lucro | Não pode ser negativa |
| Taxa da plataforma | Deve ser maior ou igual a zero e menor que 100% |
| Nome do item | Obrigatório |
| Material selecionado | Deve estar ativo |

Outras regras:

- Não permitir itens duplicados na mesma composição ou consolidar automaticamente suas quantidades.
- Não realizar cálculos com campos inválidos.
- Não permitir divisão por zero na fórmula do preço final.
- Exibir mensagens claras quando houver dados inválidos.
- Se não houver materiais ou embalagens selecionados, apresentar custo zero.

# 11. Precisão matemática e arredondamento

Os valores de cadastro e os cálculos deverão preservar casas decimais além das duas utilizadas na apresentação.

O JavaScript utiliza `Number`, que trabalha com representação binária de ponto flutuante. Portanto, os desenvolvedores deverão tomar cuidados para evitar erros de precisão.

Recomendações:

- Não arredondar cada material individualmente para duas casas antes da soma.
- Preservar a precisão dos preços unitários.
- Arredondar somente na apresentação ou no momento definido pela regra comercial.
- Utilizar uma estratégia de precisão decimal consistente, como cálculos em unidades fracionárias com escala adequada ou uma implementação decimal baseada em strings e inteiros.
- Não converter valores de alta precisão para centavos antes de terminar os cálculos de custo.

A regra de arredondamento do preço sugerido deverá ser aplicada somente depois do cálculo completo do preço final.

# 12. Critérios de aceite

A aplicação será considerada funcional quando atender aos seguintes critérios.

## Página inicial

- [ ] Exibir o nome Pixel's Art Studio.
- [ ] Exibir as três ferramentas.
- [ ] Permitir acessar cada ferramenta.
- [ ] Permitir retornar à página inicial.

## Precificação de chaveiros

- [ ] Carregar materiais cadastrados.
- [ ] Permitir selecionar vários materiais.
- [ ] Permitir informar quantidades.
- [ ] Calcular o custo individual dos materiais.
- [ ] Calcular o custo total dos materiais.
- [ ] Calcular a mão de obra.
- [ ] Calcular o custo total de produção.
- [ ] Calcular o lucro.
- [ ] Aplicar a taxa da plataforma.
- [ ] Calcular o preço final.
- [ ] Sugerir preço comercial terminado em ,90.
- [ ] Atualizar os resultados automaticamente.
- [ ] Não incluir custos de embalagem.

## Precificação de embalagens

- [ ] Carregar embalagens cadastradas.
- [ ] Permitir selecionar várias embalagens.
- [ ] Permitir informar quantidades.
- [ ] Calcular custos individuais.
- [ ] Calcular o custo total.
- [ ] Não aplicar margem de lucro.
- [ ] Não aplicar taxa de plataforma.

## Alteração de preços

- [ ] Listar todos os materiais.
- [ ] Listar todas as embalagens.
- [ ] Permitir editar preços.
- [ ] Permitir cadastrar novos itens.
- [ ] Permitir desativar e reativar itens.
- [ ] Atualizar os dados persistidos.
- [ ] Refletir alterações nas ferramentas de cálculo.

## Persistência

- [ ] Salvar os dados no LocalStorage.
- [ ] Recuperar os dados após fechar e abrir o navegador.
- [ ] Não sobrescrever dados existentes na inicialização.
- [ ] Permitir exportar e importar backup.
- [ ] Permitir restaurar os dados iniciais.

## Compatibilidade

- [ ] Funcionar em navegadores modernos de desktop.
- [ ] Funcionar em navegadores modernos de Android.
- [ ] Funcionar em Safari no iPhone.
- [ ] Adaptar a interface a diferentes larguras de tela.
- [ ] Permitir utilização por toque e por mouse.
- [ ] Não depender de conexão com a internet para as funcionalidades principais.

# 13. Cenários de teste

## Cenário 1 — Precificação básica de chaveiro

Entradas:

- Materiais: R$ 3,60798.
- Tempo: 30 minutos.
- Custo por minuto: R$ 0,10.
- Margem: 30%.
- Taxa: 0%.

Resultado esperado:

- Mão de obra: R$ 3,00.
- Custo total: R$ 6,60798.
- Lucro: R$ 1,982394.
- Preço final: R$ 8,590374.
- Preço sugerido: R$ 8,90.

## Cenário 2 — Precificação com taxa da plataforma

Entradas:

- Custo total de produção: R$ 100,00.
- Margem: 30%.
- Taxa da plataforma: 20%.

Resultado esperado:

- Lucro: R$ 30,00.
- Preço final: R$ 162,50.

## Cenário 3 — Precificação de embalagem

Entradas:

- Envelope A5: 1 unidade.
- Saquinho: 1 unidade.
- Lacre: 1 unidade.
- Plástico bolha: 1 unidade.

Resultado esperado:

- Custo total: R$ 1,06163.

## Cenário 4 — Alteração de preço

1. Abrir a ferramenta de alteração de preços.
2. Alterar o preço da Corrente Bolinhas.
3. Salvar.
4. Abrir a ferramenta de precificação de chaveiros.
5. Selecionar Corrente Bolinhas.

Resultado esperado: o novo preço deverá ser utilizado automaticamente.

## Cenário 5 — Persistência

1. Alterar o preço de um material.
2. Fechar a aplicação.
3. Abrir novamente.

Resultado esperado: o preço alterado deverá permanecer salvo.

## Cenário 6 — Acesso por celular

1. Abrir o endereço da aplicação em um navegador de smartphone.
2. Acessar as três ferramentas.
3. Alterar quantidades e preços.
4. Navegar entre as telas.

Resultado esperado: todas as funcionalidades deverão estar disponíveis e a interface deverá se adaptar à tela, sem exigir instalação de aplicativo.

# 14. Considerações finais e diretrizes de desenvolvimento

A aplicação deverá priorizar simplicidade, modularidade e facilidade de manutenção.

As regras de negócio não deverão ficar misturadas ao código de apresentação das telas.

Cada ferramenta deverá possuir sua própria função de cálculo, sem dependência direta da outra.

Os cadastros de materiais e embalagens deverão ser compartilhados por meio de um módulo responsável pela leitura, atualização e persistência dos dados.

A aplicação deverá ser preparada para futuras expansões, como:

- Novos tipos de produtos artesanais.
- Novos materiais.
- Novos tipos de embalagem.
- Diferentes taxas de plataformas.
- Histórico de precificações.
- Cadastro de diferentes composições de produtos.

Essas expansões não fazem parte da primeira versão e não deverão aumentar desnecessariamente a complexidade da implementação inicial.

**Objetivo da primeira entrega:** disponibilizar uma ferramenta web responsiva, funcional e confiável para calcular custos de chaveiros e embalagens, além de permitir a manutenção centralizada dos preços dos itens utilizados.

---

# 15. Especificação de UX/UI — Identidade Visual

## 15.1. Conceito visual

A aplicação deverá adotar uma identidade visual inspirada no estilo Kawaii, com aparência delicada, amigável e moderna.

O design deverá transmitir:

- Leveza.
- Organização.
- Delicadeza.
- Criatividade.
- Simplicidade.
- Facilidade de utilização.

A interface deverá utilizar elementos arredondados, cores pastéis, cartões com cantos suaves e botões visualmente amigáveis.

Evitar uma aparência excessivamente corporativa, rígida ou industrial.

A estética deverá ser consistente em todas as ferramentas.

## 15.2. Paleta de cores

A identidade visual deverá utilizar três cores principais:

| Cor | Código HEX | Aplicação |
|---|---|---|
| Azul pastel | `#9cd6fc` | Cor primária, destaques e elementos de navegação |
| Rosa pastel | `#ff97e4` | Cor secundária, botões de destaque e detalhes decorativos |
| Lavanda | `#cfd5ee` | Fundos secundários, cartões e elementos de apoio |

### Aplicação das cores

**Azul pastel — #9cd6fc**

Deverá ser utilizado principalmente em:

- Botões primários.
- Links e elementos de navegação.
- Destaques de informações.
- Ícones selecionados.
- Elementos de interação.

**Rosa pastel — #ff97e4**

Deverá ser utilizado principalmente em:

- Botões secundários.
- Destaques visuais.
- Indicadores de ações.
- Pequenos elementos decorativos.
- Identificação de resultados importantes.

**Lavanda — #cfd5ee**

Deverá ser utilizado principalmente em:

- Fundos de cartões.
- Áreas secundárias.
- Painéis de informações.
- Bordas e divisórias suaves.
- Elementos de agrupamento.

### Cores complementares

Para garantir contraste e legibilidade, poderão ser utilizadas cores neutras:

| Cor | Código HEX | Aplicação |
|---|---|---|
| Branco | `#ffffff` | Fundo de cartões e campos |
| Fundo suave | `#fff8fd` | Fundo principal da aplicação |
| Texto principal | `#45415a` | Títulos e textos |
| Texto secundário | `#77738a` | Descrições e informações auxiliares |
| Verde suave | `#b9e8cc` | Confirmações e operações concluídas |
| Vermelho suave | `#ffc4cc` | Erros e alertas |

As cores complementares não deverão competir visualmente com a paleta principal.

## 15.3. Formato dos elementos

A interface deverá priorizar bordas arredondadas.

Referências de arredondamento:

| Elemento | Border Radius |
|---|---:|
| Cartões principais | 20px |
| Botões | 16px |
| Campos de formulário | 14px |
| Cards pequenos | 16px |
| Modais | 24px |
| Tags e indicadores | 999px |

Evitar elementos com cantos excessivamente retos.

Os cartões poderão possuir sombras suaves para criar sensação de profundidade, sem exagerar nos efeitos.

Exemplo de sombra:

`0 4px 16px rgba(69, 65, 90, 0.07)`

## 15.4. Tipografia

A tipografia deverá ser amigável, arredondada e de fácil leitura.

Sugestões:

- Títulos: Nunito.
- Textos e formulários: Nunito.
- Valores monetários: Nunito com peso semibold ou bold.

Caso seja necessário funcionar totalmente offline, a fonte deverá ser incluída localmente no projeto. Não depender de Google Fonts ou outros serviços externos.

Características:

- Títulos com peso 700 ou 800.
- Textos comuns com peso 400 ou 500.
- Valores importantes com peso 700.
- Tamanhos adequados para leitura em smartphones.

Evitar fontes manuscritas ou excessivamente decorativas nos campos de cálculo.

## 15.5. Ícones e elementos decorativos

A aplicação poderá utilizar ícones com aparência arredondada e amigável.

Referências visuais:

- Estilo de ícones outline.
- Traços suaves.
- Formas simples.
- Poucos detalhes.
- Elementos decorativos discretos.

Poderão ser utilizados pequenos elementos gráficos relacionados ao universo artesanal, como:

- Estrelinhas.
- Corações.
- Flores.
- Miçangas.
- Pequenos brilhos.

Os elementos decorativos não deverão prejudicar a leitura nem ocupar espaço excessivo.

Os ícones deverão ser armazenados localmente ou implementados com SVG inline para preservar o funcionamento offline.

## 15.6. Página inicial — Dashboard

A página inicial deverá apresentar o nome **Pixel's Art Studio** e três cartões grandes de acesso às ferramentas.

### Cabeçalho

- Nome da aplicação: Pixel's Art Studio.
- Pequeno subtítulo.
- Elemento decorativo discreto.

### Área principal

**Cartão 1 — Precificação de Chaveiros**

- Fundo azul pastel.
- Ícone relacionado a chaveiros ou miçangas.
- Título em destaque.
- Descrição curta.
- Botão de acesso.

**Cartão 2 — Precificação de Embalagens**

- Fundo lavanda.
- Ícone relacionado a caixas ou embalagens.
- Título em destaque.
- Descrição curta.
- Botão de acesso.

**Cartão 3 — Materiais e Preços**

- Fundo rosa pastel.
- Ícone relacionado a etiquetas ou configurações.
- Título em destaque.
- Descrição curta.
- Botão de acesso.

Os cartões deverão possuir animações suaves ao passar o mouse, como pequena elevação e alteração discreta da sombra.

Em computadores, os três cartões poderão ser exibidos lado a lado. Em smartphones, deverão ser apresentados verticalmente.

## 15.7. Tela de precificação de chaveiros

A tela deverá ser organizada em duas áreas principais.

### Área 1 — Composição do produto

Um cartão contendo a lista de materiais utilizados.

Cada material deverá ser apresentado em uma linha ou pequeno cartão contendo:

- Seleção do material.
- Preço unitário.
- Campo de quantidade.
- Custo calculado.
- Botão para remover.

O botão de adicionar material deverá possuir destaque visual e ser facilmente identificado.

### Área 2 — Parâmetros e resultado

Os parâmetros de produção deverão ser organizados em um cartão próprio:

- Tempo de produção.
- Custo por minuto.
- Margem de lucro.
- Taxa da plataforma.

O resultado deverá aparecer em um cartão de destaque.

O preço sugerido deverá receber maior destaque visual, utilizando a cor azul pastel ou rosa pastel.

A organização deverá facilitar a leitura do cálculo, permitindo identificar rapidamente:

1. Custo dos materiais.
2. Custo da mão de obra.
3. Custo total.
4. Lucro.
5. Preço final.
6. Preço sugerido.

## 15.8. Tela de precificação de embalagens

A interface deverá manter o mesmo padrão visual da tela de chaveiros.

A lista de embalagens deverá ser apresentada em cartões ou linhas arredondadas.

Cada item deverá apresentar:

- Nome da embalagem.
- Preço unitário.
- Quantidade.
- Custo individual.
- Opção para remover.

O custo total deverá ser apresentado em um cartão destacado na parte inferior ou lateral da tela.

Não deverão existir campos relacionados à margem de lucro, mão de obra ou taxa da plataforma.

## 15.9. Tela de alteração de preços

A área administrativa deverá utilizar uma interface organizada e simples.

Deverá possuir duas abas:

- Materiais.
- Embalagens.

Cada aba deverá apresentar os itens em cartões ou tabela estilizada.

As informações deverão incluir:

- Nome.
- Preço unitário.
- Status.
- Ação de edição.

Os botões de edição deverão possuir aparência amigável e cantos arredondados.

A alteração de preço poderá ocorrer por meio de um modal.

O modal deverá apresentar:

- Nome do item.
- Campo de preço unitário.
- Botão salvar.
- Botão cancelar.

A confirmação de alteração deverá apresentar uma mensagem visual discreta.

## 15.10. Campos e formulários

Todos os campos de entrada deverão seguir o padrão visual Kawaii.

Características:

- Fundo branco.
- Bordas arredondadas.
- Bordas em tons suaves de lavanda.
- Espaçamento interno confortável.
- Destaque azul pastel quando selecionados.
- Texto escuro para boa legibilidade.

Campos numéricos deverão permitir edição simples e apresentar unidades quando aplicável.

Exemplos:

- Tempo: minutos.
- Margem: %.
- Taxa: %.
- Quantidade: unidades.
- Preço: R$.

## 15.11. Botões

Os botões deverão apresentar:

- Bordas arredondadas.
- Cores pastéis.
- Texto legível.
- Espaçamento adequado.
- Transições suaves.

Estados visuais:

**Normal:** cor de fundo padrão.  
**Hover:** leve alteração de cor ou sombra.  
**Active:** pequena redução visual do botão.  
**Disabled:** aparência esmaecida, indicando indisponibilidade.

Os botões principais deverão utilizar azul pastel.

Os botões secundários poderão utilizar rosa pastel ou lavanda.

Ações destrutivas, como restaurar cadastros, deverão utilizar identificação visual de alerta e exigir confirmação.

## 15.12. Animações e interações

A aplicação poderá utilizar animações discretas para tornar a experiência mais agradável.

Exemplos:

- Elevação suave dos cartões ao passar o mouse.
- Transição de cores dos botões.
- Pequena animação ao abrir modais.
- Atualização suave dos resultados.
- Feedback visual ao salvar alterações.

As animações deverão ser rápidas e discretas.

Evitar animações excessivas, elementos piscantes ou movimentos constantes.

Respeitar a preferência do sistema operacional por redução de movimento (`prefers-reduced-motion`).

## 15.13. Responsividade

O design deverá ser adaptável a diferentes resoluções.

**Desktop:**

- Dashboard com três cartões lado a lado.
- Área de cálculo com distribuição em colunas.
- Resultados em painel lateral ou cartão destacado.

**Tablet:**

- Cartões organizados em duas colunas quando houver espaço.
- Formulários com distribuição adaptável.

**Smartphone:**

- Layout em coluna única.
- Cartões ocupando a largura disponível.
- Campos com largura adequada.
- Botões grandes e fáceis de pressionar.
- Resultados em cartões verticais.
- Navegação simplificada.

Nenhuma funcionalidade deverá depender exclusivamente de interações com mouse.

## 15.14. Acessibilidade e legibilidade

Apesar da proposta visual delicada, a aplicação deverá priorizar a acessibilidade.

Requisitos:

- Contraste adequado entre texto e fundo.
- Campos com identificação textual.
- Botões com nomes claros.
- Navegação por teclado.
- Indicação visual de foco.
- Mensagens de erro compreensíveis.
- Não utilizar somente cores para indicar erros ou sucesso.
- Tamanho de fonte confortável.

As cores pastéis deverão ser utilizadas preferencialmente em fundos, bordas e elementos decorativos. Textos importantes deverão utilizar cores mais escuras.

## 15.15. Design Tokens CSS

Para manter a identidade visual consistente, os desenvolvedores deverão centralizar as cores e os principais valores de estilo em variáveis CSS.

Exemplo:

```css
:root {
    /* Cores principais */
    --color-blue: #9cd6fc;
    --color-pink: #ff97e4;
    --color-lavender: #cfd5ee;

    /* Cores complementares */
    --color-white: #ffffff;
    --color-background: #fff8fd;
    --color-text: #45415a;
    --color-text-secondary: #77738a;

    /* Feedback */
    --color-success: #b9e8cc;
    --color-error: #ffc4cc;

    /* Bordas */
    --radius-card: 20px;
    --radius-button: 16px;
    --radius-input: 14px;
    --radius-modal: 24px;

    /* Sombras */
    --shadow-card:
        0 4px 16px rgba(69, 65, 90, 0.07);

    /* Espaçamentos */
    --spacing-small: 8px;
    --spacing-medium: 16px;
    --spacing-large: 24px;
}
```

Os desenvolvedores deverão utilizar essas variáveis em todos os componentes, evitando definir cores e dimensões de maneira inconsistente.

## 15.16. Referência geral da experiência desejada

A aplicação deverá se aproximar visualmente de um pequeno painel de organização de uma loja artesanal.

A inspiração deverá combinar:

- Estética Kawaii.
- Interface moderna.
- Cores pastel.
- Cartões arredondados.
- Elementos delicados.
- Organização visual.
- Facilidade de utilização.

O resultado deverá ser uma aplicação visualmente agradável, mas principalmente funcional.

**Diretriz principal:** a aparência deverá ser Kawaii sem comprometer a clareza dos cálculos, a leitura dos valores ou a facilidade de navegação.

---

# 16. Entrega esperada

A equipe deverá entregar:

1. Todos os arquivos HTML, CSS e JavaScript necessários.
2. A aplicação com as três ferramentas funcionais.
3. Os cadastros iniciais de materiais e embalagens.
4. A persistência local dos cadastros.
5. As funcionalidades de backup e restauração.
6. A interface responsiva seguindo a identidade visual definida.
7. Instruções simples para executar a aplicação por meio de um servidor HTTP estático local.

A entrega deverá ser testada em pelo menos um navegador de desktop e um navegador de smartphone.

**Nome oficial do produto: Pixel's Art Studio.**
