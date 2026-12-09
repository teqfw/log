# usage.md

Version: 20260825

## Host Composition Root

The host application configures its Container and supplies logging policy. Do not construct a provider by importing `src/**` modules, and do not treat this package as a host bootstrap library.

## Select Console Formatting

The Console Writer injects `TeqFw_Log_Formatter_Text$` by default. To use JSON output, configure a host DI preprocessor to substitute `TeqFw_Log_Formatter_Json$` for that dependency before the first Container resolution. A host may substitute its own compatible formatter instead; it must implement `format(record)` and return a string. Configure the preprocessor according to the installed `@teqfw/di` version's composition contract and verify the resulting host composition.

For `@teqfw/di` 2.12.2, the following host preprocessor performs that substitution. It depends on the internal parsed identifier carrier (`addressKind` and `address`), which is not a stable public DI API; recheck it and the integration when upgrading DI.

```js
// src/Log/JsonFormatter.mjs, in the host's App_ namespace
export default () => (dependency) => {
    if (dependency.addressKind === 'teq' && dependency.address === 'TeqFw_Log_Formatter_Text') {
        return {...dependency, address: 'TeqFw_Log_Formatter_Json'};
    }
    return dependency;
};
```

Configure the host namespace and preprocessor on the Container before any `get()`:

```js
const container = new Container({
    namespaces: [
        ...entries.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext})),
        {prefix: 'App_', target: path.resolve('src'), defaultExt: '.mjs'},
    ],
    preprocessors: ['App_Log_JsonFormatter$'],
});
```

Here `entries` is the namespace registry result and `path` is `node:path`, as in the package's getting-started host example. If the registry already supplies the `App_` mapping, do not add it again. Replace the target address with a host formatter's DI address to select a custom implementation.

Both supplied formatters produce one physical line per record, escaping line breaks including U+2028 and U+2029. BigInt values become strings, cycles become `[Circular]`, and errors retain available `name`, `message`, `stack`, `code`, and `cause` fields. Repeated non-cyclic references are serialized in each location. Serialization is not lossless for arbitrary JavaScript values: for example, Map and Set entries are not preserved. Neither formatter mutates the record or its metadata. A custom formatter can deliberately emit multiple lines; a Writer that directly consumes structured records does not need a formatter.

## Canonical DI Usage

```js
export default function Service({logger}) {
    const log = logger.forSource('App_User_Service');

    return {
        async load(userId) {
            log.info('User profile loaded', {userId});
        },
    };
}

export const __deps__ = {
    default: {
        logger: 'TeqFw_Log_Provider$',
    },
};
```

## Required Practices

- receive `TeqFw_Log_Provider` through TeqFW DI or assembly;
- bind a stable source once with `forSource(source)`;
- use short human-readable messages;
- pass machine-readable metadata through `data`;
- use `data.err` for caught errors;
- check `isEnabled(level)` only when payload construction is expensive.

## Configure Policy At Runtime

Inject the shared `TeqFw_Log_Policy$` only into a host configuration component. Each Provider shares that Policy with its bound loggers, so changes take effect immediately for existing loggers.

```js
export default function LogPolicyConfig({policy}) {
    return {
        configure() {
            policy.setRules({
                '*': 'info',
                'TeqFw_Db_*': 'debug',
                'App_Import_*': 'trace',
            });

            policy.setRule('App_Import_Run', 'debug');
        },
    };
}

export const __deps__ = {
    default: {
        policy: 'TeqFw_Log_Policy$',
    },
};
```

`setRules(rules)` atomically replaces all rules. Its input must be a non-empty object containing the `*` default rule. Each pattern is either `*`, an exact TeqFW source, or a source-prefix ending in one `*`; each value is one of the fixed log levels or `none`. `setRule(pattern, level)` updates one rule and retains the rest.

Policy log levels are thresholds: a `debug` rule enables `debug`, `info`, `warn`, `error`, and `fatal`. `none` is not a log level; it disables every log level for its matching source. Set `{'*': 'none'}` to disable logging entirely, then add a more specific rule to re-enable a source. The longest literal matching pattern wins.

For policy text already loaded by the host, call `policy.applyText(text)`. The grammar is one `pattern=level` rule per line; blank lines and lines beginning with `#` are ignored. Syntax errors, duplicate patterns, missing defaults, invalid patterns, and invalid levels leave the active rules unchanged.

For an explicit Node.js file, inject `TeqFw_Log_Policy_File$` into a Node-only host component and call `await apply(path)`. The component reads UTF-8 text and applies the same grammar. It never discovers paths itself:

```js
export default function NodeLogPolicyLoader({policyFile}) {
    return {
        async apply() {
            await policyFile.apply('/etc/my-app/log.policy');
        },
    };
}

export const __deps__ = {
    default: {
        policyFile: 'TeqFw_Log_Policy_File$',
    },
};
```

Inject `TeqFw_Log_Policy_Factory$` into a host component and call `create({'*': 'info', 'App_Import_*': 'trace'})` only when an independent Policy instance is needed. It does not automatically replace the shared Policy used by an existing Provider; host composition decides where the independent instance belongs.

## Discouraged Practices

- creating source-bound loggers inside business methods;
- depending on package-internal files through undocumented subpath imports;
- constructing `Logger`, `Level`, a record factory, or a writer from `src/**`;
- using file paths, package names, or generic labels as `source`;
- encoding metadata into message strings;
- inventing mandatory `event` names;
- logging raw secrets or full user payloads.
