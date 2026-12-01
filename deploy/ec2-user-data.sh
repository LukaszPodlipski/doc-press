#!/usr/bin/env bash
# EC2 user data for Ubuntu 24.04: swap, Docker with the Compose plugin.
set -euxo pipefail

# t3.small has 2 GB of RAM, not enough to build the Nuxt image next to running Postgres and RustFS
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

curl -fsSL https://get.docker.com | sh
usermod -aG docker ubuntu
