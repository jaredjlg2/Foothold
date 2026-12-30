# Foothold V4 solo simulation

Use the title screen to choose V3 (JavaScript) or V4 (Blood and JavaScript). The query parameters `?engine=v3` and `?engine=v4` select the initial engine. V4 is the default for this experiment. A browser without WebAssembly falls back to V3. Multiplayer uses the original JavaScript server.

The Blood module runs the A* search, path smoothing obstacle queries, non-ridge sight and solid shot tests, target scoring, grenade height and sniper drop. The host still manages the world, AI orders, terrain, special ridge geometry, unit hitboxes, rendering, input and networking. Both versions use the same renderer and graphics preferences.

## Comparison

Choose **Compare speed** and **Run comparison**. Both versions run the same 2,400 fixed steps of Val de Saire, seed 79, with regular AI and periodic orders for the other army. The test warms up each engine, alternates the order across four paired rounds, and reports median wall time for the simulation loop. It excludes map creation, module initialization, rendering and network traffic. It samples unit positions and health every ten simulated seconds and compares final objective ownership and base health. Use the optional FPS counter separately during play.

## Build and test

The checked-in battle-wasm.js embeds the compiled module for the offline HTML and the existing trusted site builder. From the repository root, use Blood 0.0.28 with a WebAssembly-capable Clang and matching wasm-ld on PATH. Set BLOOD_WASM_LD if needed. The build uses optimization level 1. This revision was built with WASI SDK 35 for the wasm32-unknown-unknown target.

    cd blood
    blood load .
    blood check
    blood test --engine vm
    cd ..
    node blood/build.mjs
    node build.mjs
    node --test test/blood.test.mjs
    node test/engine.cjs

The browser test requires Chrome and playwright or PW pointing to playwright-core. Run pnpm test for the game tests. To exercise existing tests under Blood, use Node's --import option with a module that calls useBlood(true) from engine.js.

The WebAssembly workspace is allocated once per page. Navigation refresh replaces the obstacle arrays and grids, invalidating cached geometry. Keep this invariant when adding dynamic map elements.
