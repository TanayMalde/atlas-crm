# Atlas CRM

A personal CRM.

## Local habit tracker

The standalone tracker runs in a browser without an account. Start a local
static server from the repository root, for example:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/>. Add a habit using a nonblank name, edit its
name with **Save name**, or remove it with **Delete**. Names are trimmed.

Habits are stored in the browser's `localStorage` on this device and are not
sent to a remote service. Storage is specific to the browser and site origin;
clearing site data, changing origins, or using private browsing can remove or
isolate it. Browser storage may also be unavailable or full. The tracker
reports storage failures instead of claiming a save. If saved data cannot be
read, editing is disabled to avoid overwriting it.

Edits are serialized across tabs with the browser's Web Locks API; browsers
without that API reject edits rather than risk overwriting another tab's data.

Run the tests with Node.js:

```powershell
node --test tests/*.test.mjs
```
