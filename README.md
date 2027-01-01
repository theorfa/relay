# Relay

Relay is an AI agent orchestrator. Users write out a list of small tasks (this will later be automatable using a research agent).

Tasks are nodes in a DAG. Edges represent dependencies. Agents will be run in parallel once all of their dependencies have finished running successfully.

### relay.yml example

```yaml
max_concurrency: 256

default:
  agent:
    backend: opencode
    model: Big Pickle

tasks:
  - id: Task A
    kind: agentic
    input: Optimize the control loop in "src/main.hc"
  - id: Task B
    kind: shell
    input: make >> /tmp/project_build_log.log
    dependsOn:
      - Task A
```

Default max concurrency is set to 256.
