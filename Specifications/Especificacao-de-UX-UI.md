# Especificação de UX/UI

> Documento complementar à [Especificação geral do Pixel's Art Studio](Pixels_Art_Studio_Especificacao_Completa.md).

## 9. Interface e experiência do usuário

### 9.1. Página inicial

A página inicial deverá apresentar o nome **Pixel's Art Studio** e opções de navegação para as ferramentas **Gestão de Preços** e **Gestão de Eventos**.

Cada opção deverá possuir um título, uma breve descrição e um botão de acesso.

**Gestão de Preços**

Descrição: calcule preços de chaveiros, custos de embalagens e gerencie os preços dos materiais e das embalagens.

**Gestão de Eventos**

Descrição: organize o estoque do evento, registre vendas e consulte ou exporte os dados dos eventos recentes.

### 9.2. Navegação

As ferramentas deverão permitir retornar à página inicial. Os módulos da Gestão de Preços deverão permitir navegação interna entre si; a Gestão de Eventos deverá oferecer acesso ao evento em andamento e aos dois eventos concluídos mais recentes.

A navegação deverá ser simples e consistente.

### 9.3. Formatação

- Idioma: português brasileiro.
- Moeda: BRL (R$).
- Separador decimal: vírgula.
- Separador de milhares: ponto.
- Percentuais apresentados com símbolo %.
- Campos numéricos deverão aceitar valores decimais.

### 9.4. Responsividade

A aplicação deverá funcionar em computadores, tablets e smartphones.

A interface deverá adaptar tabelas e campos para telas menores. Nenhuma funcionalidade deverá depender exclusivamente de interações com mouse.


## 15. Especificação de UX/UI — Identidade Visual

### 15.1. Conceito visual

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

### 15.2. Paleta de cores

A identidade visual deverá utilizar três cores principais:

| Cor | Código HEX | Aplicação |
|---|---|---|
| Azul pastel | `#9cd6fc` | Cor primária, destaques e elementos de navegação |
| Rosa pastel | `#ff97e4` | Cor secundária, botões de destaque e detalhes decorativos |
| Lavanda | `#cfd5ee` | Fundos secundários, cartões e elementos de apoio |

#### Aplicação das cores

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

#### Cores complementares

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

### 15.3. Formato dos elementos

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

### 15.4. Tipografia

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

### 15.5. Ícones e elementos decorativos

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

### 15.6. Página inicial — Dashboard

A página inicial deverá apresentar o nome **Pixel's Art Studio** e cartões de acesso às ferramentas Gestão de Preços e Gestão de Eventos.

#### Cabeçalho

- Nome da aplicação: Pixel's Art Studio.
- Pequeno subtítulo.
- Elemento decorativo discreto.

#### Área principal

**Cartão — Gestão de Preços**

- Fundo rosa pastel.
- Ícone relacionado a precificação, materiais ou organização.
- Título em destaque.
- Descrição curta indicando os três módulos: precificação de chaveiros, precificação de embalagens e cadastro e manutenção de preços.
- Botão de acesso.

**Cartão — Gestão de Eventos**

- Fundo azul pastel ou lavanda, mantendo contraste com o cartão de Gestão de Preços.
- Ícone relacionado a estoque, evento ou vendas.
- Título em destaque.
- Descrição curta indicando cadastro de estoque, registro de vendas e exportação.
- Botão de acesso.

Os cartões deverão possuir animações suaves ao passar o mouse, como pequena elevação e alteração discreta da sombra. O dashboard deverá adaptar os cartões à largura disponível. Dentro da Gestão de Preços, os três módulos deverão ser apresentados por navegação interna, como abas, cartões menores ou controles equivalentes.

### 15.7. Tela de precificação de chaveiros

A tela deverá ser organizada em duas áreas principais.

#### Área 1 — Composição do produto

Um cartão contendo a lista de materiais utilizados.

Cada material deverá ser apresentado em uma linha ou pequeno cartão contendo:

- Seleção do material.
- Preço unitário.
- Campo de quantidade.
- Custo calculado.
- Botão para remover.

O botão de adicionar material deverá possuir destaque visual e ser facilmente identificado.

#### Área 2 — Parâmetros e resultado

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

### 15.8. Tela de precificação de embalagens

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

### 15.9. Tela de alteração de preços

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

### 15.10. Campos e formulários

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

### 15.11. Botões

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

### 15.12. Animações e interações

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

### 15.13. Responsividade

O design deverá ser adaptável a diferentes resoluções.

**Desktop:**

- Dashboard com cartões de acesso à Gestão de Preços e à Gestão de Eventos.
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

### 15.14. Acessibilidade e legibilidade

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

### 15.15. Design Tokens CSS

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

### 15.16. Referência geral da experiência desejada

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

### 15.17. Tela de Gestão de Eventos

A tela deverá representar um espaço fixo reutilizado a cada evento, sem ação para criar eventos. Deverá permitir retornar ao dashboard.

#### Cabeçalho e evento em andamento

- Exibir a data do evento e permitir informá-la ou alterá-la.
- Indicar claramente que o evento está em andamento.
- Disponibilizar ações visíveis **Importar**, **Exportar** e **Concluir evento**.
- Persistir automaticamente as alterações do evento em andamento.

#### Estoque

Exibir nome, preço unitário, quantidade inicial e quantidade disponível de cada produto. O formulário de produto deverá solicitar nome, preço e quantidade. Em telas pequenas, os itens deverão ser apresentados em cartões ou linhas adaptadas, sem exigir rolagem horizontal para as ações principais.

#### Registro de vendas

Permitir selecionar produtos do estoque e informar quantidades. Exibir preço unitário, subtotal e total da venda; mostrar o saldo atualizado após a confirmação. Mensagens de estoque insuficiente deverão ser claras e não poderão depender apenas da cor.

#### Histórico de eventos concluídos

Disponibilizar consulta aos dois eventos concluídos mais recentes. A visualização de um evento concluído será somente para leitura, com ações para exportar seus dados.

#### Menus de importação e exportação

- Clicar em **Importar** deverá apresentar as opções **CSV** e **JSON**; após escolher, abrir o seletor de arquivo.
- Antes de substituir os produtos atuais do estoque em andamento, apresentar confirmação. Informar que vendas já registradas não serão alteradas e que as quantidades importadas se tornam os novos saldos disponíveis.
- Clicar em **Exportar** deverá apresentar as opções **CSV** e **JSON** e, em seguida, permitir escolher o evento e exportar estoque ou vendas.
- Exibir mensagens explícitas de sucesso ou erro de importação/exportação.
- Os menus e seletores deverão ser acessíveis por teclado e toque, com foco visível e nomes claros.

#### Conclusão

O botão **Concluir evento** deverá solicitar confirmação e salvar o evento para consulta futura. Após a conclusão, a tela deverá ficar pronta para o próximo evento, sem formulário de criação separado. Ao exceder dois eventos concluídos, o mais antigo deixará de aparecer no histórico.

---
