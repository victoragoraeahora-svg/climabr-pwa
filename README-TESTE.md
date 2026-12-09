# ClimaBR — Modelo testável como app de verdade (PWA)

Este é o ClimaBR (versão corrigida) empacotado como **PWA instalável**: dá para
instalar na tela inicial do celular e abrir em tela cheia, como um app de verdade.

> **Arquivo base:** cópia de `../climabr_v2_corrigido.html` (não modificado),
> com acréscimos PWA apenas: link do manifest, meta tags, registro do service
> worker e botão "Instalar app".

## Arquivos

| Arquivo | O quê |
|---|---|
| `index.html` | O app, com os acréscimos PWA |
| `manifest.webmanifest` | Nome, cores, ícones e modo standalone |
| `sw.js` | Service worker (cache `climabr-v1`) |
| `icon-192.png` | Ícone 192×192 |
| `icon-512.png` | Ícone 512×512 |
| `icon-512-maskable.png` | Ícone 512×512 maskable (área segura) |

## 1. Subir o servidor local

O PWA **não funciona abrindo o arquivo direto** (`file://`): o service worker
exige HTTP. Na pasta `pwa/`, rode:

```bash
cd ~/workspace/climabr/pwa
python3 -m http.server 8901
```

Depois, no celular ou no computador, acesse:

```
http://SEU-IP:8901/
```

- **No mesmo computador:** `http://localhost:8901/`
- **No celular:** use o IP da sua máquina na mesma rede Wi-Fi
  (descubra com `hostname -I`). Ex.: `http://192.168.0.10:8901/`
- Para testar com HTTPS de fora da rede, use um túnel (ex.: `ngrok http 8901`)
  ou hospede a pasta num servidor com HTTPS.

## 2. Instalar no Android (Chrome)

1. Abra o endereço no Chrome do celular.
2. Toque no botão verde **"Instalar app"** (canto inferior esquerdo) — ele só
   aparece quando o Chrome oferecer a instalação.
3. Se o botão não aparecer: menu ⋮ → **"Instalar app"** ou
   **"Adicionar à tela inicial"**.
4. O ícone do ClimaBR aparece na tela inicial. Toque nele: o app abre em
   **tela cheia, sem barra do navegador**.

## 3. Instalar no iPhone (Safari)

O iOS não mostra o botão "Instalar app" (o Safari não dispara
`beforeinstallprompt`), então é manual:

1. Abra o endereço no **Safari** (não funciona no Chrome do iPhone).
2. Toque no botão **Compartilhar** (quadrado com seta para cima).
3. Role e toque em **"Adicionar à Tela de Início"**.
4. Confirme com o nome "ClimaBR". O ícone aparece na tela inicial e abre em
   tela cheia.

## 4. O que testar

- [ ] **Instalar:** o ícone aparece na tela inicial e o app abre sem a barra
      do navegador (modo standalone).
- [ ] **Cadastro:** faça o cadastro marcando o consentimento; recarregue —
      o modal de cadastro deve ser pulado.
- [ ] **GPS:** ative o GPS e confirme que o app identifica seu bairro e
      libera o botão "Reportar Clima Aqui".
- [ ] **Reporte:** crie um reporte (ex.: Chuva) e vote "Confirmo";
      recarregue — reporte e voto continuam lá (localStorage).
- [ ] **Temperatura real:** navegue até sua cidade e confira a temperatura
      (Open-Meteo). Sem internet, deve aparecer `--°C`.
- [ ] **Offline (shell):** com o app já aberto uma vez, ative o modo avião e
      recarregue — a interface (lista de estados, layout) deve carregar do
      cache. As APIs (IBGE/Open-Meteo) usam o último dado em cache, se houver.
- [ ] **Mapa:** sem chave do Google Maps configurada, aparece o aviso
      "Mapa não configurado" e a lista de cidades continua funcionando.
      Com uma chave restrita em `CONFIG.GOOGLE_MAPS_API_KEY` (no topo do
      script de `index.html`), o mapa carrega.

## 5. Limitações honestas

- **Sem backend:** reportes, votos e cadastro ficam só no aparelho
  (localStorage). Um usuário **não vê** os reportes de outro. Para o
  lançamento real, falta o backend com dados compartilhados.
- **Mapa só com chave:** o Google Maps só funciona com uma chave válida e
  restrita configurada em `CONFIG.GOOGLE_MAPS_API_KEY`. Nenhuma chave vem
  incluída neste modelo.
- **Sem notificações push:** o service worker faz cache, mas não há servidor
  de push nem alertas em segundo plano.
- **CDNs externas:** Tailwind, Google Fonts e FontAwesome vêm de CDNs — sem
  internet, o visual pode ficar sem estilos. O mapa e as fontes também
  dependem de rede.
- **iOS:** a instalação é manual (Compartilhar → Adicionar à Tela de Início);
  o botão "Instalar app" só aparece no Android/Chrome.
