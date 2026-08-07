export type PinResult = "NORMAL" | "DURESS" | "INVALID";

interface PinConfig {
  normalPin: string;
  duressPin: string;
}

export function verifyPin(
  enteredPin: string,
  config: PinConfig
): PinResult {
  if (enteredPin === config.normalPin) {
    return "NORMAL";
  }

  if (enteredPin === config.duressPin) {
    return "DURESS";
  }

  return "INVALID";
}