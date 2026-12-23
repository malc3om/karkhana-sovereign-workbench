# Sovereignty Monitor — the three-layer proof

The PS: *"show, through logs or a visible network monitor, that no external
calls are made at any point. That's the actual proof of the sovereign claim."*

| Layer | Mechanism | Where |
|---|---|---|
| 1. Topology | All services on a Docker network with `internal: true` — no default route exists | `docker/docker-compose.yml` (`airlock` network) |
| 2. Firewall | Host iptables/nftables default-deny for the airlock bridge; every denied packet logged with `SWB_BLOCKED_EGRESS` prefix | `setup-firewall.sh` |
| 3. Witness | Zeek/Falco connection logs streamed to the UI radar pane; audit log records every egress attempt | this dir + `orchestrator/audit.py` |

## Quick witness (no extra infra)

```bash
sudo dmesg -w | grep --line-buffered SWB_BLOCKED_EGRESS \
  | tee -a logs/egress.log
```

Ship `logs/egress.log` lines to the UI by tailing the file from the
orchestrator and pushing over the existing ndjson stream (websocket stub
already declared in `orchestrator/main.py`).

## Full witness (recommended for the final deploy)

- **Zeek** on a mirror port of the airlock bridge → `conn.log` → never any
  external destination = the proof line for the judges.
- **Falco** (eBPF) rules: alert on any `connect()` from sandbox/orchestrator
  namespaces to non-RFC1918 addresses — stronger than packet logs because it
  is per-process.

```yaml
# falco_rule_swb.yaml (sketch)
- rule: SWB external connection attempt
  desc: any process in the workbench containers reaching non-private IPs
  condition: evt.type=connect and not fd.sip in (rfc1918_addresses)
  output: "SWB_BLOCKED_EGRESS proc=%proc.name ip=%fd.sip"
  priority: WARNING
```

## The on-stage moment

1. Radar pane visible from t=0 (all green, internal-only flows).
2. Click **"attempt external call"** in the UI (or `curl api.openai.com`
   inside the sandbox).
3. It fails; a red `SWB_BLOCKED_EGRESS` line appears in the radar + audit log.
4. That red line is the sovereign claim, proven.
