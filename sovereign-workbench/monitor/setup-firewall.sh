#!/usr/bin/env bash
# Sovereignty layer 2: default-deny egress for the airlock bridge + LOG every
# denied packet with a prefix the radar can read. Run on the HOST (Linux).
#
#   sudo bash monitor/setup-firewall.sh
#
set -euo pipefail
BRIDGE="${1:-br-sovereign_workbench-airlock}"   # docker bridge for the airlock net

iptables -N SWB_EGRESS 2>/dev/null || true
iptables -F SWB_EGRESS
# allow established sessions and intra-airlock traffic; log+drop the rest
iptables -A SWB_EGRESS -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A SWB_EGRESS -d 10.0.0.0/8 -j ACCEPT
iptables -A SWB_EGRESS -d 172.16.0.0/12 -j ACCEPT
iptables -A SWB_EGRESS -d 192.168.0.0/16 -j ACCEPT
iptables -A SWB_EGRESS -j LOG --log-prefix "SWB_BLOCKED_EGRESS "
iptables -A SWB_EGRESS -j DROP

iptables -C FORWARD -o "$BRIDGE" -j SWB_EGRESS 2>/dev/null || \
  iptables -A FORWARD -o "$BRIDGE" -j SWB_EGRESS

echo "egress default-deny active on $BRIDGE — denied packets are logged as SWB_BLOCKED_EGRESS"
echo "watch live:  sudo dmesg -w | grep SWB_BLOCKED_EGRESS"
