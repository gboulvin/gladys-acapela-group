# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-16

### Added

- Acapela Cloud text-to-speech provider (manifest `type: "tts"`): Gladys speaks with Acapela voices, chosen per language, with a default voice.
- "Test the connection" action, and documentation in English, French, German and Spanish.

### Changed

- Checked the SDK: `@gladysassistant/integration-sdk` 0.16.1 is already the latest version.

### Removed

- The demo devices, weather driver, scene trigger, scene action and widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-acapela-group/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-acapela-group/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-acapela-group/releases/tag/v1.1.0
