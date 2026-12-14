import type { PublicOutput } from "@/components/PublicOutputMaterials";

// Keep this separate from the group ledger. Use only verified public records.
// For a future release, serve approved/redacted files at the same base-relative
// path in local preview and the Pages root, and remove them when permission ends.
// Do not add private URLs/files. Static Pages paths are not access control.
export const publicOutputMaterials: readonly PublicOutput[] = [];
