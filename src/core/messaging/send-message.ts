import type { ExtensionMessage, MessageResponse } from './messages'

export function sendMessage<TResponse extends MessageResponse>(
  message: ExtensionMessage,
) {
  return chrome.runtime.sendMessage<TResponse>(message)
}
