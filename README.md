# Fin Control

Finanças da conta Nubank (com rendimento), alerta de 15% do salário, agenda com lembretes (Alexa, calendário e push), projetos de vida, cotações, ações e IA. Funciona no computador e no celular (PWA) e sincroniza os dois pelo servidor no Cloudflare.

## 1. Hospedagem: Cloudflare Workers (grátis)

O app roda no **Cloudflare Workers**, plano grátis, sem limite de publicações. Cada commit na branch `main` publica sozinho.

1. Crie uma conta em https://dash.cloudflare.com (grátis).
2. **Workers e Pages → Criar → Importar um repositório → GitHub** → autorize e escolha `fin-control`.
3. Deixe o comando de build vazio e o de deploy como `npx wrangler deploy`. O `wrangler.toml` já configura tudo: site (`public/`), API (`/api/*`), banco de dados (Durable Object) e os lembretes a cada 5 minutos.
4. Depois do primeiro deploy, em **Configurações → Variáveis e segredos**, cadastre as variáveis abaixo como **Segredo** e faça um novo deploy.

Na primeira vez que abre, o servidor copia sozinho os dados do app antigo do Netlify (`OLD_API_URL`), usando o mesmo `APP_TOKEN`.

## 2. Variáveis (segredos)

| Variável | Para quê | Obrigatória |
|---|---|---|
| `APP_TOKEN` | Senha do app (a mesma de antes). Protege seus dados. | Sim |
| `GEMINI_API_KEY` (ou `gemini_key`) | Aba IA, grátis (aistudio.google.com → Get API key) | Para IA |
| `ANTHROPIC_API_KEY` | IA com Claude (pago). O Gemini tem prioridade. | Opcional |
| `BRAPI_TOKEN` | Cotações das ações (brapi.dev) | Para ações |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | Notificações push | Para lembretes |
| `ALEXA_SKILL_ID` | Trava o endpoint só pra sua skill | Recomendado |
| `GEMINI_MODEL` / `AI_MODEL` | Padrões `gemini-3.6-flash` e `claude-haiku-5-5` | Não |

`TZ_NAME` (fuso, padrão `America/Sao_Paulo`) e `OLD_API_URL` já vêm no `wrangler.toml`.

Câmbio (PTAX do Banco Central) e CDI não precisam de chave.

Para rodar no computador: `npm install` e `npm run dev` (crie um arquivo `.dev.vars` com `APP_TOKEN=...`).

## 3. Primeiro uso

1. Abra o site → engrenagem → cole o `APP_TOKEN` → Salvar.
2. **Finanças → Importar extrato**: selecione os CSVs do Nubank (pode vários de uma vez).
3. Quando perguntar, digite o **saldo que aparece no app do Nubank**. Sem isso o saldo é só estimativa.
4. Engrenagem → confira o **salário base** (automático = soma do que entrou como Salário no mês anterior; se entrou um pagamento extra, fixe o valor). Ajuste em `public/core.js` → `DEFAULT_RULES` o seu nome e o nome da sua empresa e **quais categorias contam nos 15%** (ex.: desmarque Educação se a faculdade for gasto fixo).

**No celular (iPhone):** Safari → Compartilhar → *Adicionar à Tela de Início*. Abra pelo ícone → Agenda → *Ativar* notificações. No Android/Chrome é igual, pelo menu "Instalar app".

## 4. Extrato parcial e repetido

Cada transação do Nubank tem um *Identificador* único. Ao importar de novo o mesmo período (ou um pedaço dele), o app atualiza o que já existe e só adiciona o que é novo. Nunca duplica.

## 5. Como o rendimento é calculado

O Nubank paga 100% do CDI na conta **só depois que o dinheiro fica 30 dias parado**; no 31º dia ele paga os 30 dias retroativos, e depois rende todo dia útil. Esse rendimento **não aparece no CSV**, por isso entradas − saídas nunca bate.

O app:
- trata cada entrada como um "lote" com sua própria carência de 30 dias;
- aplica o CDI diário real do Banco Central (série 12) só em dias úteis;
- quando você gasta, tira do dinheiro mais antigo (dá pra trocar nas configurações) — o que sai antes de 30 dias perde o rendimento;
- calibra com o saldo que você informa e mostra, entre dois saldos informados, o **rendimento real** vs o estimado.

Dica: informe o saldo sempre que importar extrato. Se aparecer "extrato não fecha", falta algum período de extrato ou houve Caixinha.

## 6. Alexa

1. https://developer.amazon.com/alexa/console/ask → *Create Skill* → nome "Meu Financeiro", idioma **Português (BR)**, tipo *Custom*, hospedagem *Provision your own*.
2. *Interaction Model* → *JSON Editor* → cole `alexa/modelo-interacao.json` → *Save* → *Build*.
3. *Endpoint* → HTTPS → `https://SEU-ENDERECO.workers.dev/api/alexa` → certificado: *"My development endpoint is a sub-domain of a domain that has a wildcard certificate"*.
4. Copie o *Skill ID* para o segredo `ALEXA_SKILL_ID` no Cloudflare.
5. *Test* → ative *Development*. A skill já fica disponível nas Alexas da sua conta Amazon, sem publicar.

Uso:
- "Alexa, peça pro meu financeiro lembrar de pagar a luz amanhã às 9 horas"
- "Alexa, peça pro meu financeiro anotar dentista sexta às 3 da tarde"
- "Alexa, pergunte pro meu financeiro o que eu tenho hoje"

## 7. Siri / Atalhos (opcional)

App Atalhos → novo atalho: *Ditar texto* → *Obter conteúdo do URL*:
- URL: `https://SEU-ENDERECO.workers.dev/api/task`
- Método: POST · Cabeçalho `x-app-token: SEU_TOKEN` · Corpo JSON: `text` = Texto ditado

Também serve para n8n: `POST /api/task` com `{"text":"pagar fatura todo dia 10"}`.

## 8. Calendário

Agenda → *Copiar link* e adicione no Google Agenda (*Outras agendas → Do URL*) ou *Assinar no iPhone*. Cada atividade também tem botão .ics e Google Agenda. Obs.: calendários assinados costumam ignorar alarmes; o lembrete confiável é o push do app.

## Estrutura

```
public/            app (index.html, app.js, core.js, sw.js, manifest, ícones, vendor/chart)
server/            API (sync, IA, mercado, Alexa, push, .ics), lembretes e Web Push — independe de plataforma
src/worker.mjs     entrada do Cloudflare Workers (site + API + cron + armazenamento)
wrangler.toml      configuração do Cloudflare
netlify/           versão antiga no Netlify (builds desligados)
alexa/             modelo de interação da skill
```

Dados ficam no Durable Object do Worker (e no navegador de cada aparelho). Backup em engrenagem → Exportar.
