# Design

No design decisions. The channel fix counts the consumers of each channel and unsubscribes once the last one is gone, after a zero-delay deferral so a re-subscribe in the same commit (React Strict Mode, a page remount) keeps the channel.
