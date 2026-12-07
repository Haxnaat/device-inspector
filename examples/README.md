# Examples

Build the packages first:

```bash
npm install && npm run build
```

| Example | How to run |
| --- | --- |
| `vanilla/index.html` | Run `npx serve .` from the repository root, then open `/examples/vanilla/` |
| `node/server.mjs` | Run `node examples/node/server.mjs`, then open http://localhost:3000 |
| `node/express-handler.mjs` | Run `node examples/node/express-handler.mjs` (self-check, no Express needed) |
| `node/parse-cli.mjs` | Run `node examples/node/parse-cli.mjs "<user agent>"` |
| `react/App.tsx` | Drop into a Vite or Next.js app with `@device-inspector/react` installed |
| `vue/App.vue` | Drop into a Vue 3 app with `@device-inspector/vue` installed |
| `angular/device-banner.component.ts` | Drop into an Angular 17+ app with `@device-inspector/angular` installed |
