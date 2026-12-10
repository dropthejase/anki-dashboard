import { X } from "lucide-react";
import { useState } from "react";
import { api, errorText } from "../api";
import { useSession } from "../App";
import { Modal } from "./Modal";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const KEY = "name-prompt-dismissed";
/** Anki's own default profile names ("User 1", "User 2" and so on), which the add-on uses as the display name. */
const DEFAULT_NAME = /^User \d+$/;
export const isDefaultName = (name: string) => DEFAULT_NAME.test(name);

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Asks people still using Anki's default name to pick one their friends will recognise. Closing it is remembered in this browser. */
export function NamePrompt() {
  const { me, refresh } = useSession();
  const [dismissed, setDismissed] = useState(wasDismissed);
  const [name, setName] = useState(me?.user.display_name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const open = me !== null && isDefaultName(me.user.display_name) && !dismissed;
  function close() {
    setDismissed(true);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // ignore: it will simply ask again next time
    }
  }

  return (
    <Modal open={open} onClose={close} labelledBy="name-prompt-title">
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await api("PATCH", "/api/me", { display_name: name });
            await refresh();
          } catch (err) {
            setError(errorText(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="name-prompt-title" className="text-lg font-semibold tracking-tight">Choose a name your friends will recognise</h2>
          <button type="button" onClick={close} aria-label="Close" className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <label htmlFor="name-prompt-input" className="font-medium">Your name</label>
          <Input
            id="name-prompt-input"
            aria-describedby="name-prompt-hint"
            data-autofocus
            value={name}
            maxLength={30}
            autoComplete="off"
            required
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setName(e.target.value)}
          />
          <span id="name-prompt-hint" className="text-xs text-muted-foreground">1 to 30 characters</span>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={close} disabled={busy}>Not now</Button>
          <Button type="submit" disabled={busy}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}
