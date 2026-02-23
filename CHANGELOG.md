# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-23

### Added

- Initial release
- VTT and SRT transcript parsing with BOM and CRLF support
- YAML-based rule definitions with `keyword` and `regex` match types
- Three severity levels: `high`, `medium`, `low`
- HTML compliance report with violation highlighting and timestamps
- Rules file auto-discovery (`kustos.yaml` in scanned directory)
- Runtime validation of rules file with clear error messages
- Exit code `1` on high-severity violations for CI/CD integration
- Dual binary aliases: `kustos` and `kt`
