# 🎲 Mudae Kakera Bot

Automação que monitora canais Discord para rolls do Mudae e reage automaticamente a personagens com valor alto de kakera. Funciona com sua conta Discord — sem precisar criar app ou bot.

## ⚡ Quick Start

```bash
# 1. Instalar dependências
npm install

# 2. Copiar e preencher configuração
cp .env.example .env
# Edite o .env com seu token e IDs dos canais

# 3. Rodar em modo dev (hot-reload)
npm run dev
```

## 🐳 Deploy com Docker (VPS)

```bash
# 1. Copiar e configurar .env
cp .env.example .env
nano .env

# 2. Build e subir
docker compose up -d --build

# 3. Ver logs
docker compose logs -f

# 4. Parar
docker compose down
```

## ⚙️ Configuração

| Variável | Descrição | Default |
|---|---|---|
| `DISCORD_TOKEN` | Token da sua conta Discord | **obrigatório** |
| `MUDAE_BOT_ID` | ID do bot Mudae | `432610292342587392` |
| `CHANNEL_IDS` | IDs dos canais (vírgula) | **obrigatório** |
| `MIN_KAKERA_VALUE` | Valor mínimo para reagir | `500` |
| `REACT_EMOJI` | Emoji da reação | `❤️` |
| `REACT_DELAY_MS` | Delay base (ms) | `1500` |
| `LOG_LEVEL` | Nível de log | `info` |

## 🔧 Como pegar o Token

1. Abra o Discord no **navegador** (discord.com)
2. `Ctrl+Shift+I` → aba **Network**
3. Envie qualquer mensagem em algum canal
4. Clique na request `messages` → **Headers**
5. Copie o valor de `authorization`

## 🔧 Como pegar IDs dos canais

1. Discord → Configurações → Avançado → **Modo Desenvolvedor** ✅
2. Clique direito no canal → **Copiar ID do Canal**

## 🔧 Habilitar Kakera na Rolls

No servidor Discord, execute:
```
$togglekakerarolls
```

## 📁 Estrutura

```
src/
├── index.ts              # Entry point
├── config.ts             # Configuração (env vars)
├── api/
│   └── discord.ts        # REST API (reações)
├── gateway/
│   └── client.ts         # WebSocket Gateway
├── events/
│   └── messageCreate.ts  # Handler de mensagens
├── services/
│   └── mudaeParser.ts    # Parser de embeds do Mudae
└── utils/
    └── logger.ts         # Logger colorido
```

## ⚠️ Aviso

Usar automação com conta de usuário (selfbot) viola os Termos de Serviço do Discord. Use por sua conta e risco.
