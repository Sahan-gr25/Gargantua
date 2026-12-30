# How the website goes live

`Checks` runs on every pull request and every push to `Development`: type check, tests, and a build and start of the same Docker image the server runs.

`Deploy website` runs only when someone presses **Actions → Deploy website → Run workflow** on `Development`. It runs the checks, sends the code to the server, and checks the live sites.

On the server, `vps-deploy.sh` builds the new version and tries it out next to the running site. It switches over only if the home page and the database answer. If the new version then fails, the previous one is started again. Visitors may notice a few seconds of downtime during a switch.

## One-time setup

1. **Server:** copy `vps-deploy.sh` to `/opt/gargantua/deploy.sh`, owned by root, mode 700. Later changes to the script in this repository do not reach the server by themselves.
2. **Server:** add one line to `/root/.ssh/authorized_keys`. The SSH server's settings stay as they are.

   ```
   restrict,command="/opt/gargantua/deploy.sh" ssh-ed25519 <public key> gargantua-website-deploy
   ```

   `restrict,command=` means this key can only run that one script: no shell, no file copying, no port forwarding.
3. **GitHub:** create an environment named `production`, allow only the `Development` branch, and add three environment secrets: `VPS_HOST`, `VPS_KNOWN_HOSTS` and `VPS_DEPLOY_KEY`.
4. **GitHub:** make `Development` the default branch. GitHub shows the **Run workflow** button only for workflows on the default branch.

To turn it off, delete the line from `authorized_keys`.

## Good to know

- The deploy never replaces `docker-compose.yml` or `production.env` on the server. Change those by hand.
- Anyone who can push to `Development` can put code live with the next deploy, and that code can read the website's own settings, including its database login.
