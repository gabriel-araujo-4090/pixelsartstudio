# Pixel's Art Studio

Aplicação estática, sem backend próprio. Materiais e embalagens são persistidos no Supabase; a página `pages/login.html` valida a conta e o grupo, mantém a sessão entre páginas e recarregamentos, e as páginas da aplicação redirecionam para o login quando não há sessão.
Os dados locais são mantidos apenas como backup/migração e não são mais a fonte ativa.

## Páginas

- `index.html`: página inicial.
- `pages/chaveiros.html`: custos e preço sugerido dos chaveiros.
- `pages/embalagens.html`: custo dos materiais de embalagem.
- `pages/materiais.html`: cadastros, preços, backup e restauração.
- `pages/eventos.html`: estoque, vendas, importação/exportação e histórico de eventos.
- `pages/login.html`: login e validação de acesso à área compartilhada.

## Executar localmente

Sirva esta pasta com qualquer servidor HTTP estático local (por exemplo, a extensão Live Server do VS Code) e abra o endereço local indicado, normalmente `http://127.0.0.1:5500`. O endereço HTTP local é recomendado para que o armazenamento do navegador permaneça consistente entre navegadores.

Para mover os cadastros entre navegadores, use a exportação e importação de backup JSON na área **Materiais e preços**. O login valida o usuário e o grupo; materiais e embalagens são carregados e gravados no Supabase. A migração e o SQL versionado estão descritos em [Specifications/Plano-de-Implementacao-Supabase.md](Specifications/Plano-de-Implementacao-Supabase.md) e em [supabase/migration_2026_12_25_catalog.sql](supabase/migration_2026_12_25_catalog.sql).
