/**
 * In-app replacement for React Native's `Alert`.
 *
 * The exported `Alert` object is call-compatible with `Alert.alert(title, message?, buttons?)`,
 * so migrating a screen is an import swap. Rendering happens in `components/ui/AppDialogHost`,
 * which must be mounted once near the navigation root.
 */

export type AppDialogButtonStyle = 'default' | 'cancel' | 'destructive';

export type AppDialogButton = {
  text: string;
  onPress?: () => void;
  style?: AppDialogButtonStyle;
};

export type AppDialogTone = 'neutral' | 'success' | 'warning';

export type AppDialogOptions = {
  tone?: AppDialogTone;
  emoji?: string;
  /** Backdrop tap closes without running any button handler. Defaults to true. */
  dismissable?: boolean;
  onDismiss?: () => void;
};

export type AppDialogRequest = {
  id: number;
  title?: string;
  message?: string;
  buttons: AppDialogButton[];
  tone: AppDialogTone;
  emoji?: string;
  dismissable: boolean;
  onDismiss?: () => void;
};

export type AppToastRequest = {
  id: number;
  text: string;
  tone: AppDialogTone;
  emoji?: string;
  durationMs: number;
};

export type AppDialogState = {
  dialogs: AppDialogRequest[];
  toasts: AppToastRequest[];
};

const TOAST_DEFAULT_MS = 2_600;
const MAX_TOASTS = 3;

let nextId = 1;
let state: AppDialogState = { dialogs: [], toasts: [] };
const listeners = new Set<() => void>();

function setState(next: AppDialogState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function subscribeAppDialogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAppDialogState(): AppDialogState {
  return state;
}

function pushDialog(request: Omit<AppDialogRequest, 'id'>): number {
  const id = nextId++;
  setState({ ...state, dialogs: [...state.dialogs, { ...request, id }] });
  return id;
}

export function dismissAppDialog(id: number) {
  if (!state.dialogs.some((dialog) => dialog.id === id)) return;
  setState({ ...state, dialogs: state.dialogs.filter((dialog) => dialog.id !== id) });
}

export function dismissAppToast(id: number) {
  if (!state.toasts.some((toast) => toast.id === id)) return;
  setState({ ...state, toasts: state.toasts.filter((toast) => toast.id !== id) });
}

/** Ephemeral bottom banner — use for "collected / not enough / too far" feedback. */
export function appToast(
  text: string,
  options?: { tone?: AppDialogTone; emoji?: string; durationMs?: number }
): number {
  const id = nextId++;
  const toast: AppToastRequest = {
    id,
    text,
    tone: options?.tone ?? 'neutral',
    emoji: options?.emoji,
    durationMs: options?.durationMs ?? TOAST_DEFAULT_MS,
  };
  const kept = state.toasts.slice(-(MAX_TOASTS - 1));
  setState({ ...state, toasts: [...kept, toast] });
  return id;
}

/**
 * `Alert.alert`-compatible entry point.
 *
 * A call with only a title and no buttons degrades to a toast: those are pure acknowledgements
 * and a blocking modal for each one made the map feel like a permission prompt.
 */
export function appAlert(
  title?: string,
  message?: string,
  buttons?: AppDialogButton[],
  options?: AppDialogOptions
): void {
  const hasButtons = Array.isArray(buttons) && buttons.length > 0;
  const trimmedTitle = title?.trim() ? title : undefined;
  const trimmedMessage = message?.trim() ? message : undefined;

  if (!hasButtons && !trimmedMessage) {
    if (!trimmedTitle) return;
    appToast(trimmedTitle, { tone: options?.tone, emoji: options?.emoji });
    return;
  }

  pushDialog({
    title: trimmedTitle,
    message: trimmedMessage,
    buttons: hasButtons ? buttons : [],
    tone: options?.tone ?? 'neutral',
    emoji: options?.emoji,
    dismissable: options?.dismissable ?? true,
    onDismiss: options?.onDismiss,
  });
}

/** Promise wrapper for confirm flows that read better as `await`. */
export function appConfirm(params: {
  title?: string;
  message?: string;
  confirmText: string;
  cancelText: string;
  destructive?: boolean;
  tone?: AppDialogTone;
  emoji?: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    pushDialog({
      title: params.title,
      message: params.message,
      buttons: [
        { text: params.cancelText, style: 'cancel', onPress: () => settle(false) },
        {
          text: params.confirmText,
          style: params.destructive ? 'destructive' : 'default',
          onPress: () => settle(true),
        },
      ],
      tone: params.tone ?? 'neutral',
      emoji: params.emoji,
      dismissable: true,
      onDismiss: () => settle(false),
    });
  });
}

export const AppAlert = { alert: appAlert };

/** Drop-in name so `import { Alert } from 'react-native'` becomes a one-line swap. */
export { AppAlert as Alert };
