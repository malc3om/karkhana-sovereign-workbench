pkill dockerd 2>/dev/null
rm -f /tmp/_t 2>/dev/null; rm -rf /tmp/_o 2>/dev/null
echo "--- kvm available for microVM? ---"
ls -la /dev/kvm 2>&1
echo "--- rootless userns ---"
unshare -Ur echo rootless-userns-ok 2>&1
echo "--- other runtimes ---"
for b in crun runc podman nerdctl lxc-start firecracker; do command -v $b >/dev/null 2>&1 && echo "have: $b"; done
