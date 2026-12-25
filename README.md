# Pixel's Art Studio

Aplicação estática, sem backend próprio. Materiais, embalagens e Gestão de Eventos usam persistência no Supabase, compartilhada com o grupo autenticado; a página `pages/login.html` valida a conta e o grupo e mantém a sessão entre páginas.
Os dados locais anteriores de eventos são mantidos como cópia e podem ser migrados com prévia e confirmação. A migração SQL de eventos deve ser aplicada no Supabase antes da publicação do frontend.

## Páginas

- `index.html`: página inicial.
- `pages/chaveiros.html`: custos e preço sugerido dos chaveiros.
- `pages/embalagens.html`: custo dos materiais de embalagem.
- `pages/materiais.html`: cadastros, preços, backup e restauração.
- `pages/eventos.html`: estoque, vendas, importação/exportação e histórico de eventos.
- `pages/login.html`: login e validação de acesso à área compartilhada.

## Executar localmente

Sirva esta pasta com qualquer servidor HTTP estático local (por exemplo, a extensão Live Server do VS Code) e abra o endereço local indicado, normalmente `http://127.0.0.1:5500`. O endereço HTTP local é recomendado para que o armazenamento do navegador permaneça consistente entre navegadores.

Para mover os cadastros entre navegadores, use a exportação e importação JSON em **Materiais e preços**. O SQL e as etapas de migração estão em [Specifications/Plano-de-Implementacao-Supabase.md](Specifications/Plano-de-Implementacao-Supabase.md), [supabase/migration_2026_12_25_catalog.sql](supabase/migration_2026_12_25_catalog.sql) e [supabase/migration_events_online.sql](supabase/migration_events_online.sql).
