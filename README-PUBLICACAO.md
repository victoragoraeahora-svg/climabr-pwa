# ClimaBR — Publicação do PWA no GitHub Pages

Pacote pronto para publicar: basta subir o conteúdo desta pasta num
repositório GitHub e ativar o Pages. Nenhum build é necessário — o PWA é
só HTML/JS estático (o backend já está no Render).

## O que vai neste pacote

- `index.html` — o app (PWA) completo.
- `sw.js` — service worker (cache `climabr-v13`).
- `manifest.webmanifest` — nome, ícones, cores e `start_url`.
- `icon-192.png`, `icon-512.png`, `icon-512-maskable.png` — ícones.
- `iniciar_climabr.bat` — atalho para rodar localmente no Windows
  (`http://localhost:8901`, necessário para o login do Google funcionar
  em teste local; no GitHub Pages não é usado).

## Passo 1 — Criar o repositório no GitHub

1. No GitHub, **New repository** com o nome `climabr-pwa` (público).
2. Suba **o conteúdo desta pasta** (não a pasta em si) na branch `main`:
   ```bash
   git init
   git add index.html sw.js manifest.webmanifest icon-*.png iniciar_climabr.bat README-PUBLICACAO.md
   git commit -m "ClimaBR PWA — publicação inicial"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/climabr-pwa.git
   git push -u origin main
   ```
   Não suba arquivos `.bak-*` nem o `climabr.db` — eles não fazem parte do app.

## Passo 2 — Ativar o GitHub Pages

1. No repositório, **Settings → Pages**.
2. Em **Build and deployment → Source**, escolha **Deploy from a branch**.
3. Branch: **main**, pasta: **/ (root)**. Salve.
4. Aguarde 1–2 minutos. A URL resultante será:
   `https://SEU-USUARIO.github.io/climabr-pwa/`
   (troque `SEU-USUARIO` pelo seu nome de usuário no GitHub).

## Passo 3 — Cadastrar a origem no Google Cloud Console

O login com Google só funciona a partir de origens cadastradas. Sem este
passo, o botão "Continuar com o Google" falha com erro de origem:

1. Abra [console.cloud.google.com](https://console.cloud.google.com) →
   **APIs e serviços → Credenciais**.
2. Abra o **OAuth Client ID** usado no PWA (o mesmo de
   `CONFIG.GOOGLE_OAUTH_CLIENT_ID`).
3. Em **Origens JavaScript autorizadas**, adicione exatamente:
   `https://SEU-USUARIO.github.io`
   (só o domínio, sem o caminho `/climabr-pwa/` e sem barra no final).
4. Salve. Para testar localmente, `http://localhost:8901` já deve estar
   cadastrado (é a origem do `iniciar_climabr.bat`).

## Passo 4 — Conferir o backend

O PWA já vem apontando para o backend em produção
(`CONFIG.API_BASE_URL = 'https://climabr-backend.onrender.com'`).
Depois de publicar:

1. Abra a URL do Pages no celular e teste: Brasil → SP → Pirassununga
   (a lista de bairros deve vir do servidor).
2. Crie um reporte e vote nele — o voto aparece para outros usuários.
3. Se o backend estiver "dormindo" (plano free do Render), a primeira
   requisição pode demorar 30–60 s; recarregue se necessário.

## Atualizações depois

Para atualizar o app publicado, basta subir o `index.html`/`sw.js` novo
no repositório: o Pages republica sozinho em 1–2 minutos e o service
worker (`climabr-v13`, com o número subindo a cada versão) atualiza o app
instalado na próxima abertura. **Não é preciso republicar o backend para
mudar só o PWA** — e vice-versa.
