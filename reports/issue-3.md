# Issue 3: Single-Line Console Logging

## Objective and plan

The built-in Console Writer previously passed structured data as a separate console argument. Console rendering could spread one record across multiple physical lines. The goal is single-line default output and a replaceable formatter while preserving structured Writer integration and severity-based console selection.

1. Define the formatter contract and host composition boundary in the project context.
2. Delegate console representation to an injected formatter and provide text and JSON implementations.
3. Cover serialization, Writer behavior, and DI composition; update consumer documentation and declarations.
4. Run package, publication, context, and convention checks; record remaining limitations.

## Implementation

- The Console Writer injects `TeqFw_Log_Formatter_Text$` and calls `format(record)`, then selects the console method from the record level. Its default output is one human-readable physical line including structured data.
- `TeqFw_Log_Formatter_Json$` emits one JSON object per line. A host may substitute it or a compatible custom formatter through a DI preprocessor. A structured Writer can continue to consume records directly without a formatter.
- Both standard formatters escape line separators, including U+2028 and U+2029, and leave the input record and metadata unchanged. They serialize BigInt as strings and cycles as `[Circular]`, preserve repeated non-cyclic values in each location, and include available `name`, `message`, `stack`, `code`, and `cause` fields for native errors.
- The existing Writer failure isolation and source, policy, and structured record contracts remain in place. Consumer documentation, the package skill, declarations, and project context describe the new behavior.

## Verification checklist

- [x] Unit checks passed.
- [x] Integration checks passed, including formatter selection through DI.
- [x] TypeScript typecheck passed.
- [x] Publish smoke test passed.
- [x] `teqfw-platform` validation: valid.
- [x] ADSM validation: 0 errors; 1 warning that the root `AGENTS.md` is older than the current template.
- [x] ESM validation passed for the changed modules.
- [ ] Full-package ESM validation reported one pre-existing Date type issue in `Record/Factory`.

The documented production preprocessor was also exercised with the actual Console Writer and JSON Formatter using `@teqfw/di` 2.12.2, and the resulting output was parsed as JSON.

## Limits and follow-up

- The example preprocessor relies on the DI parsed identifier carrier fields `addressKind` and `address`. The installed DI skill describes that carrier as internal; the example is version-specific and must be rechecked when upgrading DI.
- Serialization is a presentation rather than a lossless JavaScript object encoding. Map and Set entries are not preserved; cyclic references become a marker. Custom formatters may intentionally produce multiline output.
- npm publication and downstream application updates are separate work and were not performed.
