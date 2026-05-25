# 📱 Agenda IA — PWA para iPhone

Chatbot de agenda que funciona como app no iPhone, sem App Store, sem PC permanente.  
Você sobe uma vez no Vercel (gratuito) e depois usa só pelo iPhone.

---

## ⚡ Resumo rápido

1. Subir no Vercel (gratuito) — **único momento que precisa do PC**
2. Configurar Google Calendar — **no navegador, qualquer dispositivo**
3. Acessar o link no Safari → "Adicionar à Tela de Início" → **virou um app!**

---

## 🛠️ Passo 1 — Subir no Vercel

### 1a. Criar conta no GitHub (se não tiver)
Acesse **https://github.com** → Sign up → crie uma conta gratuita.

### 1b. Criar conta no Vercel
Acesse **https://vercel.com** → "Sign up" → entre com sua conta GitHub.

### 1c. Subir o projeto

**Opção fácil (arrastar e soltar):**
1. Acesse **https://vercel.com/new**
2. Clique em **"Deploy without Git"** (ou "Browse" / "Import")
3. Arraste a pasta `agenda-ia-pwa` inteira ou o arquivo zip
4. Clique em **Deploy** e aguarde (~1 minuto)
5. Ao final, você terá um link tipo: `https://agenda-ia-abc123.vercel.app`

**Opção GitHub (para atualizar depois):**
1. Crie um repositório no GitHub e suba os arquivos
2. No Vercel, importe o repositório
3. O Vercel faz o deploy automaticamente

---

## 🔑 Passo 2 — Adicionar a chave Anthropic no Vercel

1. No painel do Vercel, clique no seu projeto
2. Vá em **Settings → Environment Variables**
3. Adicione:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** sua chave (obtenha em https://console.anthropic.com/ → API Keys)
4. Clique em **Save**
5. Vá em **Deployments → clique nos 3 pontinhos → Redeploy**

---

## 🔑 Passo 3 — Configurar o Google Calendar

### 3a. Criar o Client ID

1. Acesse **https://console.cloud.google.com/**
2. Crie um projeto: clique no seletor de projeto no topo → **"Novo Projeto"** → dê um nome → Criar
3. Ative a API do Calendar:
   - Menu esquerdo: **"APIs e Serviços" → "Biblioteca"**
   - Pesquise **"Google Calendar API"** → Ativar
4. Configure o consentimento OAuth:
   - Menu: **"APIs e Serviços" → "Tela de consentimento OAuth"**
   - Tipo: **Externo** → Criar
   - Nome do app: `Agenda IA` | Email: seu email → Salvar e continuar (nas próximas telas)
   - Em **"Usuários de teste"** → `+ Add Users` → adicione seu email → Salvar
5. Crie as credenciais:
   - Menu: **"Credenciais"** → **"+ Criar Credenciais" → "ID do cliente OAuth"**
   - Tipo: **Aplicativo da Web**
   - Nome: `Agenda IA PWA`
   - Em **"Origens JavaScript autorizadas"**, clique em **"+ Adicionar URI"** e cole:
     ```
     https://seu-projeto.vercel.app
     ```
     (use o link real que o Vercel te deu)
   - Clique em **Criar** → copie o **Client ID** (parece `123456789-abc....apps.googleusercontent.com`)

### 3b. Colar o Client ID no app

1. Abra o arquivo `src/config.js`
2. Substitua `SEU_GOOGLE_CLIENT_ID_AQUI` pelo Client ID copiado
3. Salve o arquivo e faça um novo deploy no Vercel

---

## 📱 Passo 4 — Instalar no iPhone como app

1. Abra o **Safari** no iPhone (deve ser Safari, não Chrome)
2. Acesse o link do seu projeto Vercel
3. Toque no ícone de **Compartilhar** (quadrado com seta para cima)
4. Role para baixo e toque em **"Adicionar à Tela de Início"**
5. Confirme o nome **"Agenda IA"** → **Adicionar**
6. Pronto! O ícone aparece na tela inicial como qualquer app 🎉

---

## 💬 Exemplos de uso

| Você fala | O app faz |
|---|---|
| "Reunião com cliente amanhã às 14h" | Cria evento no Calendar |
| "Quais meus eventos desta semana?" | Lista os eventos |
| "Cancela a reunião de sexta" | Remove o evento |
| "Consulta médica na quinta às 10h na Clínica X" | Cria com local |
| "Atualiza a reunião do João para as 16h" | Edita o horário |

---

## ❓ Problemas comuns

**"Erro: Failed to fetch"**
→ A variável `ANTHROPIC_API_KEY` não foi salva no Vercel ou faltou o Redeploy.

**Login Google não abre / dá erro**
→ Confirme que a URL do Vercel está nas "Origens JavaScript autorizadas" no Google Cloud Console.

**App some da tela de início**
→ Acesse de novo pelo Safari e adicione novamente.

**"Este app não está verificado"**
→ Normal para apps em teste. Clique em "Avançado" → "Ir para Agenda IA" para continuar.

---

## 💰 Custo

- **Vercel:** Gratuito (plano Hobby)
- **Anthropic:** Pague por uso (~U$0.003 por conversa)
- **Google Calendar API:** Gratuito
