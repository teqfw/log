# concepts.md

Version: 20260825

## Root Dependency

`TeqFw_Log_Provider` is the root dependency intended for DI-managed package code.

Consumers should receive the provider through TeqFW DI and derive source-bound loggers from it.

## Source-Bound Logger

`TeqFw_Log_Logger` is always bound to a stable TeqFW component source such as `App_User_Service`.

Once created, the logger should be reused for that source rather than recreated inside business methods.

## Immutable Records

`TeqFw_Log_Record` instances are immutable DTOs created by the package record factory.

The reference logger normalizes records before writing them and freezes metadata objects to keep log payloads stable after emission.

## Minimal Contract

The package defines a deliberately small logging surface:

- fixed level set;
- source-bound logger methods;
- structured `message + data` record shape;
- reference console writer.

The built-in console writer prefixes its human-readable message with the record's local timestamp in `YYYYMMDD-HHMMSS.MMM(+HH:MM)` form. This is output formatting only; `record.time` remains the unchanged structured timestamp value for custom Writers.

The Console Writer delegates representation to `TeqFw_Log_Formatter_Text$` by default. The text formatter emits a single physical line including structured data; `TeqFw_Log_Formatter_Json$` emits one JSON object per line. Both escape line breaks, including U+2028 and U+2029, leave their inputs unchanged, convert BigInt to strings, represent cycles as `[Circular]`, and include available error `name`, `message`, `stack`, `code`, and `cause`. Repeated non-cyclic references are serialized in each location. Serialization is not lossless for arbitrary JavaScript values. Custom formatters implement `format(record): string` and may emit multiple lines. The Writer still chooses the console method by severity.

## Runtime Policy

The Provider shares one mutable `TeqFw_Log_Policy` with every bound logger. Its default rule is `*=info`; a rule's log level is a threshold. Rules are `*`, exact TeqFW sources, or a trailing source-prefix `*`, and the longest literal match wins. The special Policy value `none` disables every log level for a matching source; `*=none` disables logging entirely. Policy, not Writer, decides whether a record is enabled. Changing its rules immediately affects existing loggers.

`@teqfw/log` owns the compact policy-file grammar (`pattern=level`, with blank lines and `#` comments) and explicit `TeqFw_Log_Policy_File$` loading. It does not locate host files or depend on cfg.

The package does not define transports, sinks, batching, configuration discovery, or an application bootstrap API.

## Host Composition Root

`@teqfw/log` does not construct a logging provider outside DI. The host application owns Container setup, writer selection, lifecycle, and shutdown policy. Package and application modules receive `TeqFw_Log_Provider` through DI or another host-owned assembly boundary.

Internal `src/**` modules, including the logger, level map, record factory, and writer implementations, are not public import APIs.

The Writer contract is `write(record): void`. A host can supply a compatible
custom writer through its composition policy; the host also owns its startup,
flushing, and shutdown. The default Provider depends on
`TeqFw_Log_Console_Writer$`, so installing a writer alone does not replace it.
Writers consuming structured records directly do not need a formatter.

## Structured Data

Machine-readable metadata belongs in `data`, not inside formatted message strings.

Reserved fields such as `err`, `code`, `requestId`, `correlationId`, `traceId`, and `spanId` may be used by higher-level tooling, but the base package does not impose an event catalog.
