three.js r181 (0.181.0), the files the game uses, unchanged except that the
addons import `three` by relative path. They are vendored because the game
was built and tuned on r181 and the platform provides a newer three, while
three@0.181.0 as an npm dependency is over the platform's 10 MB package
limit. `sideEffects: false` matches three's own package.json for these
files, so esbuild tree-shakes them as it did from node_modules.
