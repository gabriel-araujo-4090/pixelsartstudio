# Especificação Técnica e de Arquitetura

> Documento complementar à [Especificação geral do Pixel's Art Studio](Pixels_Art_Studio_Especificacao_Completa.md).

## 2. Tecnologias e restrições técnicas

A implementação deverá utilizar exclusivamente tecnologias executáveis diretamente pelo navegador.

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização e responsividade |
| JavaScript ES6+ | Regras de negócio e interações |
| LocalStorage | Persistência local dos dados |
| JSON | Estrutura dos dados armazenados e backup |

### 2.1. Restrições

- Não utilizar Java, Python, PHP ou outras linguagens executadas em servidor.
- Não utilizar banco de dados externo.
- Não utilizar APIs externas.
- Não depender de serviços em nuvem.
- Não exigir instalação de dependências para executar a aplicação.
- Não utilizar frameworks JavaScript como React, Angular ou Vue.
- A aplicação deverá funcionar sem internet depois de disponibilizados os arquivos e recursos locais.
- Fontes, ícones e demais recursos necessários deverão estar armazenados localmente, evitando dependência de CDNs.

### 2.2. Compatibilidade web e mobile

A aplicação será uma aplicação web responsiva, não um aplicativo nativo.

Deverá funcionar em navegadores modernos de computadores, tablets e smartphones, incluindo:

- Google Chrome em Windows, macOS e Android.
- Microsoft Edge em Windows e outros sistemas compatíveis.
- Safari em macOS e iOS.
- Firefox em computadores e Android, quando disponível.

A mesma base de HTML, CSS e JavaScript deverá atender a todos esses dispositivos. Não deverá existir uma versão separada para celular.

A interface deverá se adaptar à largura e à orientação da tela. Os controles deverão funcionar tanto com mouse quanto com toque.

#### 2.2.1. Forma recomendada de execução

Embora a aplicação não precise de backend, recomenda-se disponibilizar os arquivos por meio de um servidor HTTP estático, inclusive quando executado na rede local ou no próprio computador.

Evitar depender da abertura direta de arquivos `file://`, pois o comportamento de armazenamento e carregamento de recursos locais pode variar entre navegadores.

O servidor estático não executará regras de negócio nem armazenará dados: HTML, CSS e JavaScript continuarão sendo executados pelo navegador.

#### 2.2.2. Limites do armazenamento local

O LocalStorage pertence à origem do site e ao perfil do navegador. Portanto:

- Os dados não serão compartilhados automaticamente entre dispositivos.
- Os dados não serão compartilhados automaticamente entre navegadores diferentes.
- Limpar os dados do site poderá apagar os cadastros.
- O backup e a restauração em JSON deverão ser disponibilizados para transferência manual dos dados.


## 3. Arquitetura da aplicação

A aplicação deverá possuir uma página inicial e uma ferramenta principal: Gestão de Preços, organizada em três módulos.

```text
PIXEL'S ART STUDIO
│
├── Página Inicial
│   └── Gestão de Preços
│       ├── Precificação de Chaveiros
│       ├── Precificação de Embalagens
│       └── Cadastro e Manutenção de Preços
│
├── Dados Compartilhados
│   ├── Cadastro de Materiais
│   └── Cadastro de Embalagens
│
└── Persistência
    └── LocalStorage
```

Os módulos deverão manter separadas as regras de cada cálculo e compartilhar os cadastros de materiais e embalagens por meio da Gestão de Preços.

Uma alteração de preço realizada no módulo de cadastro deverá refletir nos próximos cálculos dos módulos de chaveiros e embalagens.

### 3.1. Estrutura sugerida de arquivos

```text
pixels-art-studio/
│
├── index.html
│
├── pages/
│   └── gestao-de-precos.html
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


## 8. Persistência dos dados

### 8.1. Tecnologia

Utilizar exclusivamente LocalStorage para armazenar os dados da aplicação.

Não deverá existir comunicação com servidores externos.

### 8.2. Estrutura de armazenamento sugerida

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

### 8.3. Carregamento inicial

Ao abrir a aplicação:

1. Verificar se existem dados armazenados.
2. Caso existam, carregar os dados salvos.
3. Caso não existam, inicializar os cadastros com os valores padrão definidos na [Especificação Funcional — Gestão de Preços](Especificacao-Funcional-Gestao-de-Precos.md).
4. Disponibilizar os dados para os módulos da Gestão de Preços.

A inicialização não deverá sobrescrever cadastros existentes.

### 8.4. Alterações

Toda alteração de preço, cadastro ou status deverá ser persistida automaticamente após a confirmação do usuário.

Ao navegar entre os módulos da Gestão de Preços, os dados deverão permanecer disponíveis.

### 8.5. Backup e restauração

Recomenda-se disponibilizar, no módulo de cadastro e manutenção de preços:

- Exportar cadastros para arquivo JSON.
- Importar cadastros de um arquivo JSON.
- Restaurar os dados iniciais.

Antes de importar ou restaurar dados, solicitar confirmação do usuário.

A importação deverá validar a estrutura do arquivo antes de substituir os dados existentes.

A restauração deverá ser uma ação explícita, nunca automática.


## 14. Considerações finais e diretrizes de desenvolvimento

A aplicação deverá priorizar simplicidade, modularidade e facilidade de manutenção.

As regras de negócio não deverão ficar misturadas ao código de apresentação das telas.

Cada módulo de cálculo deverá possuir sua própria função, sem dependência direta do outro. O módulo de cadastro deverá compartilhar os dados atualizados com ambos.

Os cadastros de materiais e embalagens deverão ser compartilhados por meio de um módulo responsável pela leitura, atualização e persistência dos dados.

A aplicação deverá ser preparada para futuras expansões, como:

- Novos tipos de produtos artesanais.
- Novos materiais.
- Novos tipos de embalagem.
- Diferentes taxas de plataformas.
- Histórico de precificações.
- Cadastro de diferentes composições de produtos.

Essas expansões não fazem parte da primeira versão e não deverão aumentar desnecessariamente a complexidade da implementação inicial.

**Objetivo da primeira entrega:** disponibilizar uma ferramenta web responsiva de Gestão de Preços, funcional e confiável, com módulos para calcular custos de chaveiros e embalagens e manter centralizadamente os preços dos itens utilizados.

---


## 16. Entrega esperada

A equipe deverá entregar:

1. Todos os arquivos HTML, CSS e JavaScript necessários.
2. A aplicação com a ferramenta Gestão de Preços e seus três módulos funcionais.
3. Os cadastros iniciais de materiais e embalagens.
4. A persistência local dos cadastros.
5. As funcionalidades de backup e restauração.
6. A interface responsiva seguindo a identidade visual definida.
7. Instruções simples para executar a aplicação por meio de um servidor HTTP estático local.

A entrega deverá ser testada em pelo menos um navegador de desktop e um navegador de smartphone.

**Nome oficial do produto: Pixel's Art Studio.**
