# TioTV Frontend (React + TypeScript + Vite)

## Configurar Firebase Auth

1. Copie o arquivo `.env.example` para `.env`.
2. Preencha as variaveis `VITE_FIREBASE_*` com os dados do seu projeto Firebase e `VITE_TMDB_API_KEY` com a chave de API do TMDB.
3. No console do Firebase, ative `Authentication` > `Sign-in method` > `Email/Password`.
4. Rode o projeto com `npm run dev`.

Com isso, os modais de cadastro/login passam a autenticar no Firebase e o estado de sessao fica sincronizado no topo da aplicacao.

A "Minha lista" (historico) e os favoritos ficam salvos no documento `Users/{uid}` do Firestore (campos `watchHistory` e `favorites`), entao acompanham a conta em qualquer dispositivo. As regras do Firestore precisam permitir que o usuario leia e grave o proprio documento. O que ja estava salvo somente em um navegador e enviado no primeiro login feito nele.

Para publicar o frontend, configure as mesmas variaveis `VITE_FIREBASE_*` e `VITE_TMDB_API_KEY` no provedor de hospedagem e gere uma nova build. O Vite incorpora esses valores durante a build; configurar apenas o `.env` local nao altera o site publicado.

## Testes

`npm test` roda os testes de login, pagamento e Minha lista. O Firebase e a rede são simulados, sem tocar na conta real.
