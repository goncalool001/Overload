# Overload

Your strength, set by set. App pessoal que lê os treinos do Hevy e mostra a progressão por exercício, por músculo e no tempo.

Publicada em https://overload-sigma-tawny.vercel.app (login Google, só a conta do dono).

## Ecrãs

- **Hoje:** o mês até hoje (treinos, recordes, volume, estagnados) contra o mês anterior até ao mesmo dia, o próximo treino com a carga a tentar, os últimos 30 dias de segunda a domingo, os recordes recentes, o gráfico do exercício do último recorde e a anatomia das últimas 4 semanas.
- **Exercícios:** lista com pesquisa, filtros e sparkline (desliza sozinha na web). O detalhe mostra a imagem do Hevy, a faixa de números (1RM estimado, peso máximo, recordes, × peso corporal, próximo), o gráfico (peso máximo por defeito, 1RM, volume ou reps), as sessões e os recordes por reps exatas.
- **Músculos:** anatomia, radial, séries por semana contra o alvo de 10–20 e o mapa de 12 semanas.
- **Treinos:** calendário do mês, semanas seguidas com 4+ treinos e um cartão por treino com o delta de cada exercício.
- **Metas:** força (1RM até uma data) e consistência (semanas seguidas), com ritmo e data prevista.
- **Dados:** estado da ligação ao Hevy, importar CSV, variantes a juntar, exportar (.xlsx / .csv) e idioma.

Todos os gráficos têm tooltips. Em pt-PT e en-GB.

## Regras de cálculo

Em `src/services/calc/`, em funções puras com testes:

- **1RM estimado (Epley):** peso × (1 + reps/30), só em séries `normal`. Séries acima de 12 reps só contam se a sessão não tiver nenhuma de 12 ou menos.
- **Recorde:** 1RM da sessão acima do melhor anterior. A primeira sessão é a base.
- **Estagnado:** 4+ semanas e 3+ sessões sem recorde. Sem treinar há 8 semanas, «parado».
- **Delta:** contra a última vez, exceto depois de uma pausa de 8+ semanas.
- **Próxima carga:** dupla progressão, +1 rep por série até 12, depois +1 passo do equipamento.
- **Pull ups, chin ups e dips:** o 1RM inclui o peso corporal (pesagens do Hevy). Sem pesagens, conta só o lastro.
- **Séries por músculo:** `normal` + `dropset`, 1 no principal e 0,5 em cada secundário.
- **Próximo treino:** a rotina que mais vezes seguiu a última (Push, Pull, Complementar, Lower; Full body fica de fora).

`src/services/derive/deriveTraining.ts` junta tudo e é a única fonte dos números que os ecrãs mostram. Nada de derivado é guardado.

## Correr localmente

```
npm install
npm run dev        # com VITE_FIREBASE_*: login e Firestore; sem .env: modo demo
npm run dev:live   # Hevy pelo proxy local, sem Firebase
npm test
npm run build
```

- **Modo demo:** sem `.env`, lê `fixtures/workouts.csv` (o export do Hevy, fora do repo).
- **Variáveis:** estão em `.env.example`. As do servidor (`HEVY_API_KEY`, `OWNER_EMAIL`, `FIREBASE_SERVICE_ACCOUNT`, `CRON_SECRET`) nunca levam o prefixo `VITE_`.

## Hevy

As funções em `api/hevy/` (workouts, events, templates, measurements) chamam o Hevy com a chave do servidor e só respondem à conta Google de `OWNER_EMAIL`. Em `npm run dev` o Vite responde às mesmas rotas.

A primeira sincronização lê o histórico todo; depois a app pede só os eventos desde a última alteração (`api/_sync.ts`). Abre com os dados guardados e sincroniza em segundo plano, de novo ao voltar à app depois de 5 minutos.

Limites confirmados: cabeçalho `api-key`, páginas de 10 (treinos, eventos, pesagens) e de 100 (templates), 1.000 pedidos por 5 minutos.

## Firebase

- `workouts/{uid}/items/{id}`: os treinos brutos do Hevy.
- `users/{uid}/settings/hevySync` e `exerciseGroups`: estado da sincronização e variantes confirmadas.
- `goals/{uid}/items/{id}`: as metas.

As regras estão em `firestore.rules`: cada conta só lê e escreve os seus dados.

Os templates (músculos e imagens) e as pesagens ficam em cache no browser.

## Deploy

A Vercel publica sozinha cada push para o `main`. As variáveis do servidor estão nas definições do projeto na Vercel.

- **Cron diário** (`api/cron/hevy-sync.ts`, 05:37 UTC): só corre com `CRON_SECRET` definido.
- **Versões fixadas:** `firebase-admin` 13 (a 14 puxa a `jose` 6, só ESM, e o runtime da Vercel recusa-a) e TypeScript 5.
- **`.vercelignore`:** impede que o CSV e o `.env` sejam enviados num deploy pela CLI.

## Dados pessoais

`fixtures/workouts.csv` está no `.gitignore` e no `.vercelignore`. Um `npm run build` feito localmente com o ficheiro presente inclui-o no `dist/`: não publiques esse `dist/`.

## Imagens

As imagens dos exercícios são as que o Hevy devolve nos templates. Os GIFs da Gym visual exigem licença e só aparecem com `VITE_MEDIA_LICENSED=true`.

A anatomia usa os polígonos do [react-body-highlighter](https://github.com/GV79/react-body-highlighter) (MIT; o aviso da licença está em `src/data/bodyModel.ts`).
