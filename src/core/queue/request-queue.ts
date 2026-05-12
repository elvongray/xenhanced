type QueueItem<TValue> = {
  task: () => Promise<TValue>
  resolve: (value: TValue) => void
  reject: (error: unknown) => void
}

export class RequestQueue {
  private activeCount = 0
  private readonly concurrency: number
  private readonly queue: QueueItem<unknown>[] = []

  constructor(concurrency: number) {
    this.concurrency = concurrency
  }

  enqueue<TValue>(task: () => Promise<TValue>) {
    return new Promise<TValue>((resolve, reject) => {
      this.queue.push({
        task,
        resolve: resolve as (value: unknown) => void,
        reject,
      })
      // Starts immediately when there is spare capacity; otherwise stays FIFO.
      this.processNext()
    })
  }

  clear() {
    const queuedItems = this.queue.splice(0)

    for (const item of queuedItems) {
      item.reject(new Error('Request queue cleared.'))
    }
  }

  get size() {
    return this.queue.length
  }

  get active() {
    return this.activeCount
  }

  private processNext() {
    if (this.activeCount >= this.concurrency) {
      return
    }

    const item = this.queue.shift()

    if (!item) {
      return
    }

    this.activeCount += 1

    void item
      .task()
      .then(item.resolve)
      .catch(item.reject)
      .finally(() => {
        this.activeCount -= 1
        // Completing one request may unblock exactly one queued request.
        this.processNext()
      })
  }
}
