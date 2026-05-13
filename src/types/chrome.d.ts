declare namespace chrome {
  namespace runtime {
    const id: string | undefined

    function getURL(path: string): string

    const onMessage: {
      addListener(
        callback: (
          message: unknown,
          sender: MessageSender,
          sendResponse: (response?: unknown) => void,
        ) => boolean | void,
      ): void
    }

    function sendMessage<TResponse = unknown>(
      message: unknown,
    ): Promise<TResponse>

    type MessageSender = {
      tab?: tabs.Tab
      frameId?: number
      id?: string
      url?: string
    }
  }

  namespace storage {
    const local: StorageArea
    const onChanged: {
      addListener(
        callback: (
          changes: Record<string, StorageChange>,
          areaName: 'local' | 'sync' | 'managed' | 'session',
        ) => void,
      ): void
      removeListener(
        callback: (
          changes: Record<string, StorageChange>,
          areaName: 'local' | 'sync' | 'managed' | 'session',
        ) => void,
      ): void
    }

    type StorageArea = {
      get<T extends Record<string, unknown>>(
        keys: string | string[] | Record<string, unknown> | null,
      ): Promise<T>
      set(items: Record<string, unknown>): Promise<void>
    }

    type StorageChange = {
      oldValue?: unknown
      newValue?: unknown
    }
  }

  namespace tabs {
    type Tab = {
      id?: number
      url?: string
    }
  }

  namespace i18n {
    function getMessage(messageName: string): string
  }
}
