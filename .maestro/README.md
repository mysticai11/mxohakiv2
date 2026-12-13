# HAKI Maestro E2E Flows

**Verification Status:** **Written, not verified on emulator** (no Android emulator/`adb`/`maestro` CLI present in the setup environment).

## Running Locally Against an Android Dev Build
1. Start an Android emulator (`adb devices` must show an online device).
2. Install/run the Expo development build for `com.mxohaki.app`:
   ```bash
   cd mobile
   npx expo run:android
   ```
3. Install Maestro CLI (`https://maestro.mobile.dev`) and run all flows from repo root:
   ```bash
   maestro test .maestro/
   ```
   Or run a single flow:
   ```bash
   maestro test .maestro/02-log-set.yaml
   ```

## Flows & `testID` Anchors
- `01-launch.yaml` — Cold boot sanity (`HAKI` visible)
- `02-log-set.yaml` — Start empty workout (`train-empty-workout-btn`) and log set (`workout-slide-log-bar`)
- `03-rest-timer.yaml` — Verify rest timer pill (`workout-rest-pill`) and dismiss (`workout-rest-dismiss-btn`)
- `04-smart-text-import.yaml` — Open Smart Text Import (`train-settings-btn`), enter note (`import-text-input`), preview
- `05-haki-backup-restore.yaml` — Open Settings/Vault and verify `.haki` backup/restore controls (`settings-export-btn`, `settings-restore-btn`)
