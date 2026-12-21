# Overload

Your strength, set by set. Lê os treinos do Hevy (API ou CSV) e mostra a progressão por exercício, por músculo e no tempo.

```
npm install
npm run dev     # modo demo: usa fixtures/workouts.csv (export do Hevy, fora do repo)
npm test
npm run build
```

Sem `.env` a app corre em modo demo. As variáveis estão em `.env.example`.

## Ligar ao Hevy

Com `HEVY_API_KEY` no `.env` (exige Hevy Pro):

```
npm run dev:live   # lê o Hevy pelo proxy local /api/hevy em vez do CSV
```

A primeira vez lê o histórico todo; depois só pede os eventos desde a última alteração. A chave fica no servidor: em produção são as funções em `api/hevy/`, que só respondem à conta Google de `OWNER_EMAIL`.

## Firebase

Com as variáveis `VITE_FIREBASE_*` preenchidas, a app pede login Google e guarda tudo no Firestore:

- `workouts/{uid}/items/{id}`: os treinos brutos do Hevy.
- `users/{uid}/settings/hevySync` e `exerciseGroups`: estado da sincronização e variantes confirmadas.
- `goals/{uid}/items/{id}`: as metas.

As regras estão em `firestore.rules` (`npx firebase-tools deploy --only firestore:rules`). O cron diário (`api/cron/hevy-sync.ts`) só corre na Vercel com `CRON_SECRET`.

## Como está organizado

- `src/services/calc/`: as regras, em funções puras com testes (1RM estimado, recordes, estagnação, próxima carga, músculos, metas).
- `src/services/derive/deriveTraining.ts`: a única fonte dos números que os ecrãs mostram. Nada de derivado é guardado.
- `src/services/trainingData/`: de onde vêm os treinos (CSV de demo; proxy do Hevy na fase 2).
- `src/screens/`: Hoje, Exercícios, Músculos, Treinos, Metas e Dados, em mobile e web.
- `src/services/derive/demoValidation.test.ts`: validação contra o export real. Salta-se sozinha quando o ficheiro não existe.

## Dados pessoais

`fixtures/workouts.csv` está no `.gitignore`. Um `npm run build` feito com o ficheiro presente inclui-o no `dist/`: não publiques esse `dist/`.

## Animações

Os dados dos exercícios vêm do [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) (MIT). Os GIFs são da Gym visual e exigem licença: só aparecem com `VITE_MEDIA_LICENSED=true`. A anatomia usa o [react-body-highlighter](https://github.com/GV79/react-body-highlighter) (MIT).
