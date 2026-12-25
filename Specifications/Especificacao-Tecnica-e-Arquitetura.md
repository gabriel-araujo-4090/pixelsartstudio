# Especificação Técnica e de Arquitetura

> Documento complementar à [Especificação geral do Pixel's Art Studio](Pixels_Art_Studio_Especificacao_Completa.md).

## 2. Tecnologias e restrições técnicas

A aplicação executa no navegador sem backend próprio. Login, sessão persistente e validação de grupo já usam o cliente remoto; as ferramentas de preços e eventos ainda persistem seus dados de negócio no `localStorage`. A próxima etapa para substituir essa persistência está no [Plano de Implementação Supabase](Plano-de-Implementacao-Supabase.md).

| Tecnologia | Finalidade |
|---|---|
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização e responsividade |
| JavaScript ES6+ | Regras de negócio e interações |
| LocalStorage | Persistência atual dos dados de negócio das ferramentas |
| Supabase Auth e Postgres | Login/grupo e leitura já integrados; gravação de negócio é a próxima etapa |
| Supabase Realtime | Planejado para materiais e embalagens na próxima etapa; ainda não implementado |
| JSON | Estrutura dos dados armazenados e backup |
| CSV | Importação e exportação de dados da Gestão de Eventos |

### 2.1. Restrições

- Não utilizar Java, Python, PHP ou outras linguagens executadas em servidor.
- As ferramentas de negócio continuam locais até a implementação da próxima etapa de persistência remota.
- A comunicação remota já usa o cliente oficial; qualquer leitura/gravação de dados de negócio deve manter autenticação e RLS, sem criar servidor próprio.
- Não exigir instalação de dependências para executar a aplicação.
- Não utilizar frameworks JavaScript como React, Angular ou Vue.
- O login e as consultas remotas exigem conexão. Não prometer edição offline com sincronização posterior; qualquer cache local deverá ser identificado como cache e reconciliado.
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

A aplicação deverá possuir uma página inicial e duas ferramentas independentes: Gestão de Preços, organizada em três módulos, e Gestão de Eventos, organizada em uma tela fixa reutilizada a cada evento.

```text
PIXEL'S ART STUDIO
│
├── Página Inicial
│   ├── Gestão de Preços
│   │   ├── Precificação de Chaveiros
│   │   ├── Precificação de Embalagens
│   │   └── Cadastro e Manutenção de Preços
│   └── Gestão de Eventos
│       ├── Evento em andamento: data, estoque e vendas
│       ├── Conclusão do evento
│       └── Consulta e exportação dos dois eventos concluídos mais recentes
│
├── Dados Compartilhados
│   ├── Cadastro de Materiais
│   └── Cadastro de Embalagens
│
└── Persistência
    ├── LocalStorage (dados de negócio atuais; migração planejada)
    └── PostgreSQL remoto (login/leitura de validação já integrados; próximo destino dos dados de negócio)
```

Os módulos deverão manter separadas as regras de cada cálculo. A Gestão de Preços compartilhará os cadastros de materiais e embalagens entre seus módulos. A Gestão de Eventos manterá seus produtos, vendas e histórico independentes desses cadastros.

Uma alteração de preço realizada no módulo de cadastro deverá refletir nos próximos cálculos dos módulos de chaveiros e embalagens.

### 3.1. Estrutura sugerida de arquivos

```text
pixels-art-studio/
│
├── index.html
│
├── pages/
│   ├── gestao-de-precos.html
│   └── gestao-de-eventos.html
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
│   ├── packaging-pricing.js
│   └── event-management.js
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

O `localStorage` ainda é a persistência das ferramentas de negócio; a sessão e a leitura de validação já são remotas. A substituição temporária ou definitiva das fontes de dados deverá seguir o [Plano de Implementação Supabase](Plano-de-Implementacao-Supabase.md), incluindo migração explícita, tratamento de conflitos e preservação dos backups.

### 8.2. Estrutura de armazenamento sugerida

As chaves efetivamente utilizadas pelo código atual são:

```javascript
"pixelsArtStudio.items.v1"
// Array de { id, nome, precoUnitario, categoria: "MATERIAL" | "EMBALAGEM", ativo }

"pixelsArtStudio.events.v1"
// Objeto { current: eventoEmAndamento, history: eventosConcluidos }
```

Os campos de evento, produto, venda e item de venda estão definidos na validação de `js/events-storage.js`; `history` contém no máximo dois eventos concluídos. Os parâmetros de precificação de chaveiros (tempo, custo por minuto, margem e taxa) são entradas de formulário e não são persistidos atualmente. Não inventar chaves de configuração inexistentes durante a migração.

A tela é fixa: a conclusão arquiva o evento atual, remove do histórico o mais antigo caso já existam dois e inicializa um novo evento em andamento em branco.

Uma falha ao persistir dados, inclusive por limite de armazenamento do navegador, deverá ser apresentada claramente; a interface não deverá indicar sucesso quando a gravação falhar.

### 8.3. Carregamento inicial

Ao abrir a aplicação:

1. Verificar se existem dados armazenados.
2. Caso existam, carregar os dados salvos.
3. Na persistência local atual, caso não existam, inicializar os cadastros com os valores padrão definidos na [Especificação Funcional — Gestão de Preços](Especificacao-Funcional-Gestao-de-Precos.md). Na etapa remota, a ausência de uma chave local não autoriza importar esses padrões automaticamente: carregar o catálogo do grupo, que pode estar vazio.
4. Disponibilizar os cadastros de materiais e embalagens à Gestão de Preços.
5. Carregar ou inicializar o evento em andamento e carregar os eventos concluídos sem substituir dados existentes.

A inicialização não deverá sobrescrever cadastros existentes.

### 8.4. Alterações

Na implementação atual, toda alteração de preço, cadastro ou status da Gestão de Preços é persistida localmente após confirmação; alterações no estoque e vendas também usam LocalStorage. Na próxima etapa, materiais e embalagens passam a gravar online no banco e a interface só confirma sucesso após resposta do servidor; eventos permanecem locais até etapa posterior.

Ao navegar entre as ferramentas, os dados deverão permanecer disponíveis.

### 8.5. Backup e restauração

**-hotfix- temporário; remover após a recuperação/migração dos dados locais:** Disponibilizar em todas as telas ações para exportar em JSON somente os dados locais da aplicação (`pixelsArtStudio.items.v1` e `pixelsArtStudio.events.v1`), importar o backup e limpar esses dados. Validar o arquivo e pedir confirmação antes de restaurar as chaves locais presentes nele. A importação exige sessão autenticada de proprietária e migra ao Supabase os registros ausentes sem sobrescrever dados existentes; só substitui um evento remoto em andamento se estiver vazio. Sem sessão de proprietária, rejeitar sem alterar dados. A limpeza, também confirmada pelo usuário, remove apenas as duas chaves locais de negócio após exportação e verificação da migração; não remove credenciais/tokens nem altera o Supabase. Aplicar a função atualizada em `supabase/migration_events_online.sql` antes de publicar o frontend.

No módulo de cadastro e manutenção de preços, disponibilizar:

- Exportar cadastros para arquivo JSON.
- Importar cadastros de um arquivo JSON.
- Restaurar os dados iniciais.

O backup e a restauração geral em JSON deverão incluir os cadastros, o evento em andamento e os dois eventos concluídos. O formato geral do backup deverá ser versionado. Ao restaurar um backup anterior que não contenha campos de eventos, preservar os cadastros existentes no arquivo e inicializar os campos de evento sem falha. Antes de importar um backup geral ou restaurar dados, solicitar confirmação do usuário.

A importação de backup geral deverá validar a estrutura antes de substituir os dados existentes. Ela é distinta dos menus **Importar** e **Exportar** da Gestão de Eventos:

- A importação da Gestão de Eventos aceita CSV ou JSON com produtos de estoque, valida o arquivo inteiro e solicita confirmação antes de substituir a lista de produtos do evento em andamento. Não altera registros de venda.
- A exportação da Gestão de Eventos aceita CSV ou JSON e permite selecionar estoque ou vendas do evento em andamento ou de um evento concluído retido.
- As operações de evento deverão usar APIs de arquivo/download do próprio navegador, sem serviços externos.

A restauração deverá ser uma ação explícita, nunca automática.

### 8.6. Evolução para persistência compartilhada

A próxima etapa migra materiais e embalagens em tabelas separadas, com UUID remoto e `legacy_id` para correlacionar IDs locais. O modelo de destino usa `unit_price numeric(20,8)`, preserva `unit`, `notes` e auditoria do DDL original e acrescenta `active` e `version`; alterações condicionam a gravação à versão lida e conflitos não são reaplicados automaticamente. A migração compara dados locais e remotos, exige confirmação para substituir dados remotos, mantém os backups e não oferece edição offline. Realtime deverá atualizar materiais e embalagens entre dispositivos.

As tabelas de eventos e a RPC transacional de vendas ainda precisam ser implementadas em etapa posterior. Não sincronizar o JSON bruto do LocalStorage como uma única linha sem avaliar concorrência e isolamento por grupo. O schema de referência, as diferenças, o mapeamento, as políticas e os critérios de migração estão no [Plano de Implementação Supabase](Plano-de-Implementacao-Supabase.md) e na [Arquitetura SQL dos dados da aplicação](Arquitetura-SQL-Dados-da-Aplicacao.md).

Enquanto a integração não estiver concluída, a interface e a documentação não devem afirmar que os dados são compartilhados ou que estão salvos remotamente.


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

**Objetivo da primeira entrega:** disponibilizar uma aplicação web responsiva e confiável com Gestão de Preços (cálculos e cadastros compartilhados) e Gestão de Eventos (estoque, vendas, histórico local limitado e importação/exportação de dados).

---


## 16. Entrega esperada

A equipe deverá entregar:

1. Todos os arquivos HTML, CSS e JavaScript necessários.
2. A aplicação com as ferramentas Gestão de Preços e Gestão de Eventos.
3. Os cadastros iniciais de materiais e embalagens.
4. A persistência local dos cadastros, do evento em andamento e dos dois eventos concluídos mais recentes.
5. As funcionalidades de backup e restauração.
6. A interface responsiva seguindo a identidade visual definida.
7. Instruções simples para executar a aplicação por meio de um servidor HTTP estático local.

A entrega deverá ser testada em pelo menos um navegador de desktop e um navegador de smartphone.

**Nome oficial do produto: Pixel's Art Studio.**
