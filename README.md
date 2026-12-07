# device-inspector monorepo

| Package | Description |
| --- | --- |
| [`device-inspector`](./packages/core) | Zero-dependency core: device, browser, OS, Client Hints, capabilities and screen detection |
| [`@device-inspector/react`](./packages/react) | React hooks and context |
| [`@device-inspector/vue`](./packages/vue) | Vue 3 composables and plugin |
| [`@device-inspector/angular`](./packages/angular) | Angular providers and signals |

Start with the [core documentation](./packages/core/README.md).

## Development

```bash
npm install
npm run build        # core first, then the framework packages
npm test             # all workspaces
npm run typecheck
npm run lint
npm run check:exports  # publint + are-the-types-wrong
npm run bench
npm run size
npm run pack:dry
```

Examples live in [`examples/`](./examples).

## License

[MIT](./LICENSE)
