# Especificação de Validação e Testes

> Documento complementar à [Especificação geral do Pixel's Art Studio](Pixels_Art_Studio_Especificacao_Completa.md).

## 10. Regras gerais de validação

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
- No estoque do evento, o nome é obrigatório, o preço não pode ser negativo e as quantidades devem ser inteiros não negativos.
- Uma venda deve ter quantidade inteira maior que zero e não pode exceder o saldo disponível.
- O preço promocional de uma linha de venda, quando informado, deve ser finito e maior ou igual a zero; ele não altera o preço do produto no estoque.
- O resumo da venda deve calcular a disponibilidade pela soma das unidades em estoque, não pela contagem dos produtos distintos.
- A data do evento é obrigatória para concluir o evento.
- Uma importação de estoque deve validar todos os registros antes de substituir os produtos atuais; falha de validação não pode alterar os dados existentes.


## 11. Precisão matemática e arredondamento

Os valores de cadastro e os cálculos deverão preservar casas decimais além das duas utilizadas na apresentação.

O JavaScript utiliza `Number`, que trabalha com representação binária de ponto flutuante. Portanto, os desenvolvedores deverão tomar cuidados para evitar erros de precisão.

Recomendações:

- Não arredondar cada material individualmente para duas casas antes da soma.
- Preservar a precisão dos preços unitários.
- Arredondar somente na apresentação ou no momento definido pela regra comercial.
- Utilizar uma estratégia de precisão decimal consistente, como cálculos em unidades fracionárias com escala adequada ou uma implementação decimal baseada em strings e inteiros.
- Não converter valores de alta precisão para centavos antes de terminar os cálculos de custo.

A regra de arredondamento do preço sugerido deverá ser aplicada somente depois do cálculo completo do preço final.


## 12. Critérios de aceite

A aplicação será considerada funcional quando atender aos seguintes critérios.

### Página inicial e Gestão de Preços

- [ ] Exibir o nome Pixel's Art Studio.
- [ ] Exibir Gestão de Preços e Gestão de Eventos como ferramentas independentes.
- [ ] Permitir acessar os três módulos: precificação de chaveiros, precificação de embalagens e cadastro e manutenção de preços.
- [ ] Permitir retornar à página inicial.

### Precificação de chaveiros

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

### Precificação de embalagens

- [ ] Carregar embalagens cadastradas.
- [ ] Permitir selecionar várias embalagens.
- [ ] Permitir informar quantidades.
- [ ] Calcular custos individuais.
- [ ] Calcular o custo total.
- [ ] Não aplicar margem de lucro.
- [ ] Não aplicar taxa de plataforma.

### Cadastro e manutenção de preços

- [ ] Listar todos os materiais.
- [ ] Listar todas as embalagens.
- [ ] Permitir editar preços.
- [ ] Permitir cadastrar novos itens.
- [ ] Permitir desativar e reativar itens.
- [ ] Atualizar os dados persistidos.
- [ ] Refletir alterações nas ferramentas de cálculo.

### Gestão de Eventos

- [ ] Permitir informar a data no evento em andamento, sem criar eventos pela interface.
- [ ] Permitir cadastrar, editar e remover produtos com nome, preço e quantidade.
- [ ] Exibir quantidade inicial e disponível e reduzir o saldo ao registrar uma venda.
- [ ] Registrar vendas com data/hora, produto, quantidade, preço unitário e subtotal preservados.
- [ ] Abrir o formulário de venda em modal ao selecionar **Nova venda**.
- [ ] Permitir alterar o preço unitário promocional de uma linha com a ação visual `$↓` e preservar esse valor somente no registro da venda.
- [ ] Exibir o total de unidades disponíveis para venda, distinto da quantidade de produtos cadastrados.
- [ ] Rejeitar quantidade inválida ou venda superior ao saldo, sem alterar o estoque.
- [ ] Oferecer menus Importar e Exportar, cada um com opções CSV e JSON.
- [ ] Importar estoque do evento em andamento após confirmação; substituir os produtos atuais, usar quantidades importadas como novos saldos, preservar as vendas já registradas e rejeitar arquivos inválidos sem alterações parciais.
- [ ] Permitir exportar estoque ou vendas do evento em andamento ou de um evento concluído.
- [ ] Exigir data e confirmação para concluir; disponibilizar os dados concluídos somente para consulta/exportação.
- [ ] Manter os dois eventos concluídos mais recentes e remover o mais antigo ao concluir um terceiro.
- [ ] Após concluir, disponibilizar a tela fixa para o próximo evento.

### Persistência

- [ ] Salvar os dados no LocalStorage.
- [ ] Recuperar os dados após fechar e abrir o navegador.
- [ ] Não sobrescrever dados existentes na inicialização.
- [ ] Permitir exportar e importar backup.
- [ ] Incluir evento em andamento e eventos concluídos retidos no backup geral.
- [ ] Em todas as telas, exportar para JSON somente as chaves locais de negócio, sem tokens de autenticação.
- [ ] Importar após validação e confirmação: restaurar as chaves locais e, como proprietária autenticada, migrar registros ausentes ao Supabase sem sobrescrever dados remotos.
- [ ] Permitir substituir somente um evento remoto em andamento que esteja completamente vazio; preservar eventos remotos com data, estoque ou vendas.
- [ ] Sem sessão de proprietária, rejeitar a importação sem alterar os dados locais ou remotos.
- [ ] Limpar, após confirmação, somente as chaves locais de catálogo e eventos; manter sessão, demais dados locais e registros do Supabase.
- [ ] Permitir restaurar os dados iniciais.

### Compatibilidade

- [ ] Funcionar em navegadores modernos de desktop.
- [ ] Funcionar em navegadores modernos de Android.
- [ ] Funcionar em Safari no iPhone.
- [ ] Adaptar a interface a diferentes larguras de tela.
- [ ] Permitir utilização por toque e por mouse.
- [ ] Não depender de conexão com a internet para as funcionalidades principais.


## 13. Cenários de teste

### Cenário 1 — Precificação básica de chaveiro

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

### Cenário 2 — Precificação com taxa da plataforma

Entradas:

- Custo total de produção: R$ 100,00.
- Margem: 30%.
- Taxa da plataforma: 20%.

Resultado esperado:

- Lucro: R$ 30,00.
- Preço final: R$ 162,50.

### Cenário 3 — Precificação de embalagem

Entradas:

- Envelope A5: 1 unidade.
- Saquinho: 1 unidade.
- Lacre: 1 unidade.
- Plástico bolha: 1 unidade.

Resultado esperado:

- Custo total: R$ 1,06163.

### Cenário 4 — Alteração de preço

1. Abrir o módulo de cadastro e manutenção de preços na Gestão de Preços.
2. Alterar o preço da Corrente Bolinhas.
3. Salvar.
4. Abrir o módulo de precificação de chaveiros.
5. Selecionar Corrente Bolinhas.

Resultado esperado: o novo preço deverá ser utilizado automaticamente.

### Cenário 5 — Persistência

1. Alterar o preço de um material.
2. Fechar a aplicação.
3. Abrir novamente.

Resultado esperado: o preço alterado deverá permanecer salvo.

### Cenário 6 — Acesso por celular

1. Abrir o endereço da aplicação em um navegador de smartphone.
2. Acessar os três módulos da Gestão de Preços.
3. Alterar quantidades e preços.
4. Navegar entre as telas.

Resultado esperado: todas as funcionalidades deverão estar disponíveis e a interface deverá se adaptar à tela, sem exigir instalação de aplicativo.

### Cenário 7 — Estoque e registro de venda em evento

1. Abrir Gestão de Eventos e informar a data.
2. Cadastrar um produto com preço R$ 15,90 e quantidade 10.
3. Registrar uma venda de 3 unidades.

Resultado esperado: a venda registra o preço praticado e o subtotal de R$ 47,70; o saldo disponível passa a 7 unidades. Uma tentativa de vender 8 unidades deverá ser rejeitada sem alterar o saldo.

### Cenário 8 — Importação CSV/JSON do estoque

1. No evento em andamento, cadastrar produtos e registrar uma venda.
2. Importar um arquivo CSV válido e confirmar a substituição.
3. Importar um arquivo JSON válido e confirmar a substituição.
4. Exportar o estoque e importar o arquivo exportado.
5. Tentar importar um arquivo inválido.

Resultado esperado: o estoque é substituído pelos produtos válidos do arquivo; ao reimportar a exportação, quantidade disponível torna-se o novo saldo; as vendas já registradas permanecem inalteradas; a importação inválida informa o erro e preserva o estoque atual.

### Cenário 9 — Exportação de estoque e vendas

1. Exportar estoque e vendas do evento em andamento em CSV e JSON.
2. Concluir o evento e exportar estoque e vendas do histórico.

Resultado esperado: os arquivos abrem com os campos documentados, valores e quantidades corretos, e correspondem ao evento selecionado. Exportar não altera os dados armazenados.

### Cenário 10 — Conclusão, persistência e retenção do histórico

1. Informar uma data, cadastrar estoque e registrar vendas.
2. Tentar concluir sem data; depois informar a data e concluir.
3. Reabrir a aplicação e consultar o evento concluído.
4. Concluir outros dois eventos.

Resultado esperado: a conclusão sem data é recusada; o evento concluído fica disponível para consulta/exportação, e a tela fixa fica pronta para um novo evento. Após três conclusões, somente os dois eventos concluídos mais recentes permanecem no histórico.
