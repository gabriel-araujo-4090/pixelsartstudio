# Pixel's Art Studio
## Especificação geral do produto

**Versão:** 2.1
**Tipo de aplicação:** Aplicação web responsiva, executada no navegador
**Nome oficial:** Pixel's Art Studio
**Idioma:** Português (Brasil)

Este documento apresenta a visão geral do produto e serve como índice para as especificações detalhadas. Requisitos funcionais, técnicos, visuais e de qualidade foram separados em documentos próprios para permitir que cada área evolua de forma independente.

## 1. Objetivo do projeto

Desenvolver uma aplicação web local para apoiar a gestão de preços e a operação de vendas em eventos de produtos artesanais, inicialmente voltada à produção de chaveiros de Hama Beads.

A aplicação terá duas ferramentas independentes:

1. **Gestão de Preços**, que reúne três funcionalidades:

   - **Precificação de chaveiros:** calcula custos de produção, mão de obra, lucro e preço de venda sugerido.
   - **Precificação de embalagens:** calcula o custo das embalagens utilizadas em um pedido ou produto.
   - **Cadastro e manutenção de preços:** permite consultar, cadastrar, editar, ativar e desativar materiais e embalagens utilizados nos cálculos.

   Essas funcionalidades são módulos da Gestão de Preços, não ferramentas independentes. Os cadastros de materiais e embalagens são compartilhados entre os módulos de cálculo.

2. **Gestão de Eventos:** usa uma tela fixa reutilizada a cada evento para informar a data, cadastrar estoque de produtos acabados, registrar vendas, concluir o evento e consultar/exportar os dois eventos concluídos mais recentes.

A aplicação funciona no navegador sem backend próprio. Login persistente, validação do grupo e leitura inicial remota já estão integrados; os dados de negócio das ferramentas ainda usam armazenamento local. A substituição dessa persistência e a sincronização entre dispositivos estão descritas em [Plano de Implementação Supabase](Plano-de-Implementacao-Supabase.md) e não devem ser consideradas implementadas até a conclusão dos critérios de aceite.

## 2. Organização das especificações

As especificações abaixo complementam este documento. Em caso de alteração, atualize o documento temático correspondente e mantenha esta visão geral e seus links consistentes.

| Documento | Conteúdo |
|---|---|
| [Especificação Funcional — Gestão de Preços](Especificacao-Funcional-Gestao-de-Precos.md) | Cadastros compartilhados e requisitos dos três módulos da Gestão de Preços |
| [Especificação Funcional — Gestão de Eventos](Especificacao-Funcional-Gestao-de-Eventos.md) | Estoque por evento, registro de vendas, conclusão, histórico e importação/exportação |
| [Especificação Técnica e de Arquitetura](Especificacao-Tecnica-e-Arquitetura.md) | Tecnologias, restrições, arquitetura, persistência e diretrizes de implementação |
| [Especificação de UX/UI](Especificacao-de-UX-UI.md) | Navegação, telas, identidade visual, responsividade e acessibilidade |
| [Especificação de Validação e Testes](Especificacao-de-Validacao-e-Testes.md) | Regras de validação, precisão, critérios de aceite e cenários de teste |
| [Plano de Implementação Supabase](Plano-de-Implementacao-Supabase.md) | Migração planejada da persistência local para sincronização por grupo, autenticação e RLS |

## 3. Escopo da primeira versão

A primeira versão deverá:

- Reunir as três funcionalidades na ferramenta Gestão de Preços.
- Disponibilizar a Gestão de Eventos como ferramenta independente, com estoque, vendas, conclusão e exportação/importação.
- Manter os dois eventos concluídos mais recentes disponíveis para consulta e exportação.
- Compartilhar cadastros de materiais e embalagens entre os cálculos.
- Preservar os dados localmente no navegador e oferecer backup e restauração conforme definido na especificação técnica.
- Funcionar em navegadores modernos de desktop e dispositivos móveis.
- Aplicar a identidade visual e os requisitos de experiência definidos na especificação de UX/UI.

Histórico de precificações e outras expansões permanecem fora do escopo inicial, salvo decisão posterior documentada nas especificações pertinentes. O histórico limitado dos eventos concluídos faz parte do escopo da Gestão de Eventos.
