# Deploying to AWS EC2

The whole Docker Compose stack runs on one EC2 instance, with Caddy in front for HTTPS. The app code is the same as locally; `docker-compose.prod.yml` only adds Caddy, closes the database and S3 ports and takes passwords from `.env`.

```
Internet → Elastic IP (80/443) → Caddy → app:3000 → postgres, rustfs
```

| Piece   | Choice                                                        |
| ------- | ------------------------------------------------------------- |
| Region  | `eu-north-1` (Stockholm)                                      |
| Server  | EC2 `t3.small` (2 vCPU, 2 GB RAM), Ubuntu Server 24.04 LTS    |
| Disk    | 20 GiB gp3                                                    |
| Address | Elastic IP + `sslip.io` hostname, no domain to buy            |
| Access  | Systems Manager Session Manager, no SSH port and no key pair  |
| Cost    | about $22/month (instance ~$17, public IPv4 ~$3.60, disk ~$2) |

New AWS accounts on the Free plan get $100 in credits plus up to $100 for onboarding tasks, valid for 6 months. Check the current terms on the AWS Free Tier page when you sign up.

## 1. Account

1. Sign up at https://aws.amazon.com and choose the **Free plan**.
2. Enable MFA on the root user (account menu → Security credentials).
3. Create an IAM user with console access and the `AdministratorAccess` policy, enable MFA on it, and use it from now on instead of root.
4. Billing and Cost Management → Budgets → **Create budget** → monthly cost budget of $25 with an email alert at 80%. The Free plan page in Billing shows the credits left.

## 2. IAM role for the instance

IAM → Roles → **Create role**:

- Trusted entity: AWS service, use case **EC2**.
- Permissions: `AmazonSSMManagedInstanceCore` (lets Session Manager open a shell on the instance).
- Name: `doc-press-ec2`.

## 3. Instance

Switch the region to **Europe (Stockholm)**, then EC2 → **Launch instance**:

- Name: `doc-press`.
- AMI: **Ubuntu Server 24.04 LTS**, 64-bit (x86).
- Instance type: `t3.small`.
- Key pair: **Proceed without a key pair**.
- Network settings → Edit → create a security group `doc-press-web` with two inbound rules: HTTP (80) and HTTPS (443) from `0.0.0.0/0`. Remove the SSH rule.
- Storage: 20 GiB, gp3.
- Advanced details → IAM instance profile: `doc-press-ec2`. User data: paste the contents of [`deploy/ec2-user-data.sh`](../deploy/ec2-user-data.sh) (swap and Docker).

## 4. Public address

EC2 → Elastic IPs → **Allocate Elastic IP address**, then Actions → **Associate** with the `doc-press` instance.

For the IP `3.120.45.67` the site address is `3-120-45-67.sslip.io`. That hostname resolves to the IP, so Caddy can get a Let's Encrypt certificate for it.

## 5. First deploy

EC2 → Instances → `doc-press` → **Connect** → Session Manager → Connect. In the browser shell:

```bash
sudo -iu ubuntu
cloud-init status --wait          # waits until the user data script has finished
git clone https://github.com/LukaszPodlipski/doc-press.git
cd doc-press
cp deploy/env.production.example .env
openssl rand -hex 32              # run three times, one value per secret
nano .env                         # fill SITE_ADDRESS and the secrets
docker compose up -d --build
```

The first build takes a few minutes. Then:

```bash
docker compose ps                 # every service should be running, app healthy
docker compose logs -f caddy      # look for "certificate obtained successfully"
```

Open `https://<site address>` in the browser.

If the repository is private, create a fine-grained GitHub token with read-only access to its contents and use it as the password when `git clone` asks.

### Demo data

The seed does not run automatically in production, because the demo accounts share the password from the README and anyone could log in with it. Load it when you want the demo accounts:

```bash
docker compose run --rm seed
```

## Updating

```bash
sudo -iu ubuntu
cd doc-press
git pull
docker compose up -d --build
```

Migrations are applied when the app starts.

## Stopping and cleaning up

- **Stop the instance** (Instance state → Stop) when you don't need it for a while. You pay only for the disk and the Elastic IP.
- After the semester: **Terminate** the instance and **Release** the Elastic IP, otherwise the address is still billed.

## Troubleshooting

| Symptom                                    | Check                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------ |
| Caddy can't get a certificate              | `SITE_ADDRESS` matches the Elastic IP; security group allows 80 and 443              |
| Build is killed or hangs                   | `free -h` shows 2 GB of swap; if not, the user data didn't run (`cloud-init status`) |
| `docker: permission denied`                | you are `ssm-user`, run `sudo -iu ubuntu` first                                      |
| `required variable ... is missing a value` | that variable is empty in `.env`                                                     |
| Session Manager can't connect              | the instance has the `doc-press-ec2` role; wait a few minutes after launch           |
