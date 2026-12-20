# Pixel's Art Studio

Aplicação estática, sem backend, dependências ou serviços externos. Os cadastros ficam no `localStorage` do navegador.
Cadastros salvos por uma versão anterior são atualizados automaticamente, sem apagar os dados.

## Páginas

- `index.html`: página inicial.
- `pages/chaveiros.html`: custos e preço sugerido dos chaveiros.
- `pages/embalagens.html`: custo dos materiais de embalagem.
- `pages/materiais.html`: cadastros, preços, backup e restauração.
- `pages/eventos.html`: estoque, vendas, importação/exportação e histórico de eventos.

## Executar localmente

Sirva esta pasta com qualquer servidor HTTP estático local (por exemplo, a extensão Live Server do VS Code) e abra o endereço local indicado, normalmente `http://127.0.0.1:5500`. O endereço HTTP local é recomendado para que o armazenamento do navegador permaneça consistente entre navegadores.

Não publique nem envie os arquivos para um servidor remoto. Para mover os cadastros entre navegadores, use a exportação e importação de backup JSON na área **Materiais e preços**.
