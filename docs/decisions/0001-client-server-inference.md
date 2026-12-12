# ADR 0001: Client/server inference split

- Status: Proposed
- Date: 2026-12-09

## Context

The product needs high-quality table reconstruction on Android and iOS while remaining responsive and commercially maintainable.

## Decision

Run capture-quality checks and lightweight image preparation on device. Run full table recognition behind a versioned server API. Normalize every engine result into a model-independent table contract.

## Consequences

The app requires connectivity for its first release and the business pays inference/hosting costs. In exchange, models can be warmed, batched, monitored, and upgraded independently. The contract leaves room for a later offline implementation.
