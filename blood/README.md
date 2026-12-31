# Worlds written in Blood

`depot/` is the world behind `/depot`. The built file, `public/depot/depot.wasm`, is kept in the repository, so
building the site does not need Blood. After changing the world, with Blood 0.0.28 and LLVM on the path:

```sh
cd blood/depot
blood test
blood build depot --target wasm32-unknown-unknown --emit cdylib --release -o ../../public/depot/depot.wasm
```

Then run `npx vitest run src/features/depot`, which tests the built file.
