# TigerCraft 1.21.11 teacher experiment

This branch is a source-only integration with [TigerCraft ExperimentalUpgrade](https://github.com/SMalone16/Eaglercraft-1.21.11-Server/tree/ExperimentalUpgrade). Original Gaius code stays MIT licensed. Do not publish, upload, or share compiled game files. The [Patcher terms](../patcher/TERMS.md) require each user to own and personally build their copy. Do not change the license or authentication to work around this.

## Target

Gaius v0.4.0-pre.6, Minecraft 1.21.11, protocol 774, Java 21; Paper 1.21.11 on TCP 25565. No Via or Eagler translation. This is an operator-only local experiment, not a student web deployment.

1. On a teacher-owned workstation with a legitimately installed Java Edition 1.21.11, read the [Patcher guide](../patcher/README.md) and [terms](../patcher/TERMS.md). Run the doctor and follow the documented fetch, prepare, local metadata, and build steps for profile 1.21.11. Do not accept terms on behalf of others. Keep the game input and output outside both repositories; use an empty relay registry (selfbuild's documented --no-relay-nodes option). If local metadata cannot be reproduced, stop rather than editing upstream pins.
2. For the relay, obtain the official, unmodified 1.21.11 **vanilla server** JAR from Mojang, not Paper, and place it in a separate local server-root/1.21.11/server.jar directory. The upstream version profile specifies SHA-1 64bb6d763bed0a9f1d632ec347938594144943ed. Generate the metadata using the upstream tool:

   ```bash
   export GAIUS_LOCAL_METADATA_DIR="$HOME/gaius-local-metadata"
   python3 -I patcher/tools/local-metadata.py protocols --profile 1.21.11 --server-root "$HOME/gaius-vanilla-servers" --out "$GAIUS_LOCAL_METADATA_DIR"
   ```

   The generator checks the upstream SHA-256 lock. A mismatch is a blocker, not a reason to bypass verification. Other build metadata is required for the client itself; consult the upstream guide.
3. Start the separate TigerCraft modern Paper test server. It must be reachable at 127.0.0.1:25565 on the teacher workstation (either local Paper or a private SSH/Codespaces TCP forward). Never publish the raw game port or the relay.
4. Install Node 22+ and run `bash tigercraft/start-local-relay.sh` from this fork's tigercraft branch. It binds only loopback, accepts only the local site's origin, and permits only the exact Paper host and port before the upstream LAN and DNS routes. No public relay registration, remote resource-pack fetching or synthetic keepalive proxying is configured.
5. Serve your personal site on 127.0.0.1:8780 with `python3 port/scripts/serve-dist.py --host 127.0.0.1 --port 8780 --directory /absolute/path/to/personal-build/site` (it sets the required cross-origin isolation headers). Open in current Chrome. In Gaius's relay settings add `ws://127.0.0.1:8781/tunnel` for multiplayer, disable other relays and enter server address `127.0.0.1:25565`. The relay is not itself the Minecraft server. Sign in with your real licensed account; if the browser's real authentication flow does not work, stop and record the error. Do not use an offline public server as a substitute.
6. From a separate terminal check `curl -fsS http://127.0.0.1:8781/health`. Confirm profile 774, then test login, full-height terrain, inventory and water. Compare with official desktop Java 1.21.11 against the same Paper server. Browser compatibility and real Microsoft login are not yet verified; upstream online-mode smoke uses simulated session services.

No compiled output or credentials should appear in Git, logs, Actions artifacts or public Codespaces ports. This helper is for the teacher's own evaluation only. For student deployment, secure district and rights-holder approval or choose an authorized native client. No game distribution is implemented here.
