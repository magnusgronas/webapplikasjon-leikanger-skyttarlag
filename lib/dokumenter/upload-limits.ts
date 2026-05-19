export const MAX_DOCUMENT_SIZE_BYTES = 50 * 1024 * 1024;
export const MAX_DOCUMENT_SIZE_MB = 50;
export const isDocumentFileTooLarge = (sizeBytes: number): boolean =>
    sizeBytes > MAX_DOCUMENT_SIZE_BYTES;
