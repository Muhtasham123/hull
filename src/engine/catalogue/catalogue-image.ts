import type { FileTree, Image } from '../types/machine';

/**
 * One image of the simulated Docker Hub, with everything Docker prints about it.
 * The values are copied from docs/real-output/07-images.md.
 */
export interface CatalogueImage {
  /** Repository on Docker Hub, such as "nginx". */
  repository: string;
  tag: string;
  /** The image as it is stored after a pull. The pull adds its tag. */
  image: Image;
  /** The blob lines of "docker pull", in the order Docker printed them. */
  pullBlobs: readonly PullBlob[];
  /**
   * What "docker image prune" deletes after the image's own ID: its linux/amd64
   * manifest and that manifest's attestation, from the image index on Docker Hub.
   */
  removedManifestDigests: readonly [string, string];
  /** Values that only "docker image inspect" shows. */
  inspect: ImageInspectDetails;
  /** Rows of "docker images --tree". The first is the platform of the simulated computer. */
  platforms: readonly PlatformRow[];
  /** Files of the image that the lessons look at, by absolute path. */
  files: FileTree;
  /**
   * Directories whose names were all recorded. What is inside their subdirectories was
   * not, unless those are listed too. Listing any other directory says the simulator
   * does not know it, instead of printing a list that is not complete.
   */
  listedDirectories: readonly string[];
  /** Link counts of the directories, as "ls -l" showed them in a running container. */
  linkCounts: Readonly<Record<string, number>>;
}

export interface PullBlob {
  /** The first 12 characters of the blob digest. */
  shortId: string;
  /** A layer says "Pull complete"; image metadata says "Download complete". */
  isLayer: boolean;
}

export interface ImageInspectDetails {
  /** "Created" with nanoseconds, as Docker prints it. */
  createdText: string;
  comment: string;
  /** "Size": the unpacked size of the platform the computer uses. */
  sizeBytes: number;
  /** "RootFS": digests of the unpacked layers, oldest first. */
  rootFsLayers: readonly string[];
  /** "Descriptor": the size of the image index. */
  descriptorSizeBytes: number;
  /** "Config.StopSignal": the signal "docker stop" sends first. Empty for SIGTERM. */
  stopSignal: string;
}

export interface PlatformRow {
  /** Such as "linux/amd64". */
  platform: string;
  shortId: string;
  diskUsageBytes: number;
  contentSizeBytes: number;
}
