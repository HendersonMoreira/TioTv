# TioTV Frontend (React + TypeScript + Vite)

## Configurar Firebase Auth

1. Copie o arquivo `.env.example` para `.env`.
2. Preencha as variaveis `VITE_FIREBASE_*` com os dados do seu projeto Firebase e `VITE_TMDB_API_KEY` com a chave de API do TMDB.
3. No console do Firebase, ative `Authentication` > `Sign-in method` > `Email/Password`.
4. Rode o projeto com `npm run dev`.

Com isso, os modais de cadastro/login passam a autenticar no Firebase e o estado de sessao fica sincronizado no topo da aplicacao.

A "Minha lista" (historico) e os favoritos ficam salvos no documento `Users/{uid}` do Firestore (campos `watchHistory` e `favorites`), entao acompanham a conta em qualquer dispositivo. As regras do Firestore precisam permitir que o usuario leia e grave o proprio documento. O que ja estava salvo somente em um navegador e enviado no primeiro login feito nele.

Para publicar o frontend, configure as mesmas variaveis `VITE_FIREBASE_*` e `VITE_TMDB_API_KEY` no provedor de hospedagem e gere uma nova build. O Vite incorpora esses valores durante a build; configurar apenas o `.env` local nao altera o site publicado.

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
