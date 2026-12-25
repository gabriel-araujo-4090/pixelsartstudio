# Pixel's Art Studio

Aplicação estática, sem backend próprio. As ferramentas continuam usando `localStorage`; a página `pages/login.html` valida a conta e o grupo, mantém a sessão entre páginas e recarregamentos, e as páginas da aplicação redirecionam para o login quando não há sessão.
Cadastros salvos por uma versão anterior são atualizados automaticamente, sem apagar os dados.

## Páginas

- `index.html`: página inicial.
- `pages/chaveiros.html`: custos e preço sugerido dos chaveiros.
- `pages/embalagens.html`: custo dos materiais de embalagem.
- `pages/materiais.html`: cadastros, preços, backup e restauração.
- `pages/eventos.html`: estoque, vendas, importação/exportação e histórico de eventos.
- `pages/login.html`: login e validação de acesso à área compartilhada.

## Executar localmente

Sirva esta pasta com qualquer servidor HTTP estático local (por exemplo, a extensão Live Server do VS Code) e abra o endereço local indicado, normalmente `http://127.0.0.1:5500`. O endereço HTTP local é recomendado para que o armazenamento do navegador permaneça consistente entre navegadores.

Para mover os cadastros entre navegadores, use a exportação e importação de backup JSON na área **Materiais e preços**. O login não altera os cadastros; as ferramentas ainda usam dados locais. A futura migração da persistência está descrita em [Specifications/Plano-de-Implementacao-Supabase.md](Specifications/Plano-de-Implementacao-Supabase.md).
