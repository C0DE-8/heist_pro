# CopUpBid client

## Branding

Edit the light and dark color pairs in `scripts/theme.mjs`, then run `npm run theme` from this directory. Astryx generates `src/styles/palette.css`. Commit the generated CSS with the palette changes. The shared page background, card radius, gutters, and headings live in `src/styles/global.css`.

Player pages use the dark palette. Admin pages use the saved `copup-admin-theme` preference. The admin theme button reveals the new palette from the click position. Keyboard activation uses the button center. Reduced motion skips the animation.

## Loading states

Keep the real layout around delayed content. Use `Skeleton` for individual values, `SkeletonRows` for lists, and `SkeletonTable` inside table bodies. Use the same grid and card classes as the loaded content for custom placeholders. Show empty and error states once loading ends.

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
