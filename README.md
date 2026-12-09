# @teqfw/log

<img src="skills/teqfw-log/assets/teqfw.png" alt="TeqFW" width="64">

[![npm version](https://img.shields.io/npm/v/@teqfw/log)](https://www.npmjs.com/package/@teqfw/log)
[![License](https://img.shields.io/npm/l/@teqfw/log)](LICENSE)
[![Agent Skill](https://img.shields.io/badge/Agent%20Skill-included-blue)](skills/teqfw-log/SKILL.md)

> **Human-governed. Agent-built. Agent-ready.**

A backend-neutral logging contract lets TeqFW packages emit structured records while the host controls policy and writers.

## Why use it

Source-bound loggers identify where records originate and support six severity levels. A shared mutable policy and console writer give the host a useful default.

## Getting started

Requires Node.js 20 or newer. Initialize an npm project and install the packages:

```sh
npm init -y
npm install @teqfw/log @teqfw/di
```

Create `main.mjs` at the project root and run `node main.mjs`. The host discovers installed namespace metadata and constructs its Container:

```js
import fs from 'node:fs/promises';
import path from 'node:path';
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';

const entries = await new NamespaceRegistry({fs, path, appRoot: process.cwd()}).build();
const container = new Container({
  namespaces: entries.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext})),
});
const provider = await container.get('TeqFw_Log_Provider$');
provider.forSource('App_Main').info('Application started', {ready: true});
```

The console displays an info record. Application components should receive the provider through declared `__deps__` and reuse a source-bound logger.

## Console formatting

The built-in Console Writer uses `TeqFw_Log_Formatter_Text$` by default. It writes one physical line per record, including structured data and escaped line breaks. This changes the earlier console representation, which passed data as a separate console argument. Severity still determines the console method.

The host can configure a DI preprocessor before the first Container resolution to substitute `TeqFw_Log_Formatter_Json$` for `TeqFw_Log_Formatter_Text$`, or select a compatible custom formatter. A formatter implements `format(record)` and returns a string. The JSON formatter emits one JSON object per line; a custom formatter may choose a different representation, including multiple lines. See the [host composition example](skills/teqfw-log/references/usage.md#select-console-formatting) and follow the installed `@teqfw/di` version's composition contract.

Both standard formatters leave the record and metadata unchanged. They convert BigInt values to strings, represent cyclic references as `[Circular]`, and include available `name`, `message`, `stack`, `code`, and `cause` fields for errors. Repeated non-cyclic references are serialized in each location. Serialization is not a lossless representation of arbitrary JavaScript values: for example, Map and Set entries are not preserved. Writers that consume structured records directly do not need a formatter.

## Agent Skill

The version-matched [teqfw-log skill](skills/teqfw-log/SKILL.md) covers integration and package contracts. The host controls discovery:

```sh
mkdir -p .agents/skills
ln -s ../../node_modules/@teqfw/log/skills/teqfw-log .agents/skills/teqfw-log
```

Installation does not activate the skill. A globally installed skill is also an option; the local mount tracks the installed package version.

## Scope and limitations

The default policy is `*=info`. The host selects custom writers and owns their lifecycle. The package does not discover configuration or provide storage or transports. Internal modules are not public imports.

## Part of Tequila Framework

Tequila Framework (TeqFW) is an open-source JavaScript platform for building and
evolving modular web applications with AI coding agents under human direction.
Alex Gusev created and governs the platform; Codex agents write and maintain its
code under his direction. Package Agent Skills give coding agents version-matched
guidance; deployed applications do not require an agent to run.

[TeqFW website](https://teqfw.com/) · [TeqFW packages](https://github.com/teqfw) ·
[ADSM](https://leanpub.com/adsm-en) ·
[Platform Agent Skill on npm](https://www.npmjs.com/package/@flancer32/skill-teqfw-platform) ·
[Alex Gusev](https://wiredgeese.com/) · [GitHub](https://github.com/flancer64)

## License

[Apache License 2.0](LICENSE).
