# Futebol Maluco

Jogo de futebol arcade 3D com Three.js, para computador e celular Android. Partidas de 1x1 a 5x5, doze clubes, IA, eventos de caos, orbes, áudio procedural e cache offline dos arquivos do jogo. O motor Three.js é carregado pelo CDN jsDelivr e requer internet na primeira carga e para abrir o jogo em uma instalação sem o módulo previamente armazenado pelo navegador.

## Como jogar
1. Escolha seu time e o adversário.
2. Selecione o modo 1x1, 2x2, 3x3, 4x4 ou 5x5 e a dificuldade.
3. Toque em **Jogar**.
4. No celular, use o aparelho na horizontal: joystick esquerdo para mover e **CHUTAR** para finalizar.
5. No computador, WASD ou setas movem; Espaço solicita chute. O chute tem buffer de 0,45 segundo.

## Clubes
Flamengo (FLA), Palmeiras (PAL), Corinthians (COR), São Paulo (SAO), Santos (SAN), Grêmio (GRE), Internacional (INT), Atlético Mineiro (CAM), Cruzeiro (CRU), Botafogo (BOT), Fluminense (FLU) e Vasco (VAS).

## Rodar localmente
Sirva os arquivos por HTTP (módulos ES e service worker não funcionam corretamente abrindo file://):
```bash
python -m http.server 8080
```
Abra http://localhost:8080.

## Build web e Android
```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
No Android Studio use **Build > Generate Signed Bundle / APK** para gerar APK ou AAB assinado. A pasta nativa `android/` é gerada pelo Capacitor no primeiro `npx cap add android`; ela não é substituída por arquivos web.

## GitHub Pages
O workflow `.github/workflows/deploy.yml` publica automaticamente cada push na branch `main`. Em Settings > Pages selecione **GitHub Actions** como fonte.

## PWA
O manifesto define modo fullscreen e orientação landscape. O service worker pré-armazena o HTML, CSS, módulos JS e manifesto. A primeira visita requer internet; depois de o cache ser instalado, os arquivos essenciais ficam disponíveis offline.

## Anúncios
Os IDs de exemplo estão centralizados em `js/config.js`. `enabled` começa como `false`. Para web, configure os IDs de cliente e slots reais do AdSense e a tag/script e consentimento exigidos pelo Google. Para Android, integre o SDK/plugin oficial do Google Mobile Ads ao projeto Capacitor e configure App ID, banner, interstitial e rewarded. Nenhum anúncio aparece durante a partida. O vídeo recompensado só pode ser ativado depois da integração nativa.

## Estrutura
- `index.html`, `css/style.css`: interface e layout responsivo.
- `js/game.js`: simulação da partida e renderização 3D com Three.js (campo, estádio, jogadores, gols, bola, IA, caos e orbes).
- `js/teams.js`: identidade visual dos clubes.
- `js/audio.js`: efeitos e música sintetizados por Web Audio.
- `js/ads.js`, `js/config.js`: pontos de integração e IDs de anúncios.
- `manifest.json`, `sw.js`: instalação PWA e cache offline.

## Limites de integração
IDs de anúncios são exemplos, não credenciais ativas. O SDK AdMob é nativo e exige integração no projeto Android; não é possível ativá-lo apenas com JavaScript da página. A pasta Android gerada pelo Capacitor deve ser sincronizada com `npx cap sync android`.
