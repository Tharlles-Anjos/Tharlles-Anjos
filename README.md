# AgendaPro

Sistema de agendamento web completo, em português, feito com HTML, CSS e JavaScript puro. O projeto roda direto no navegador e salva os dados em `localStorage`, sem necessidade de backend ou instalação de dependências.

## Funcionalidades

- Cadastro, edição, confirmação, conclusão, cancelamento e exclusão de agendamentos.
- Validação de campos obrigatórios e de horário comercial, das 08:00 às 18:00.
- Prevenção automática de conflito de agenda para o mesmo profissional.
- Catálogo de serviços com duração e preço.
- Lista de profissionais com especialidade.
- Busca por cliente, telefone, e-mail, serviço ou profissional.
- Filtros por status e por profissional.
- Indicadores de agendamentos do dia, confirmados, receita prevista e taxa de presença.
- Dados de exemplo para demonstração rápida.
- Layout responsivo para desktop e dispositivos móveis.

## Como executar

Abra o arquivo `index.html` em qualquer navegador moderno ou sirva a pasta com um servidor estático:

```bash
python3 -m http.server 4173
```

Depois acesse `http://localhost:4173`.

## Como testar

A lógica principal de agendamento fica em `scheduler.js` e possui testes com o módulo nativo `node:assert`:

```bash
node tests/scheduler.test.js
```
