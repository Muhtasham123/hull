/*
 * bash keeps its variables in a hash table of 1024 buckets and hands exported ones to a
 * program bucket by bucket. That is why "env" lists HOSTNAME before PWD before HOME, as
 * recorded in docs/real-output/05-shells.md. The hash is bash's FNV-1 string hash.
 */
const FNV_OFFSET = 2166136261;
const BUCKET_COUNT = 1024;

export function bashBucketOf(name: string): number {
  let hash = FNV_OFFSET;
  for (const byte of new TextEncoder().encode(name)) {
    // hash * 16777619, the FNV prime, written as shifts like bash does, kept to 32 bits.
    hash = (hash + (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24)) >>> 0;
    hash = (hash ^ byte) >>> 0;
  }
  return hash & (BUCKET_COUNT - 1);
}

/** Variable names in the order bash passes them to a program such as "env". */
export function inBashExportOrder(names: readonly string[]): string[] {
  return [...names].sort((left, right) => bashBucketOf(left) - bashBucketOf(right));
}
