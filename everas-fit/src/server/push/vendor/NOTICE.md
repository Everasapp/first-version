Vendored Web Push helpers derived from `@block65/webcrypto-web-push` (MIT).

`info.js` was adapted so HKDF info strings with null bytes do not use `\0`
string literals, which break the OpenNext/esbuild Workers bundler.
