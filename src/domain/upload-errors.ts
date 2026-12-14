/** Only application-authored validation messages may cross the upload boundary.
 * Provider/storage exceptions can contain signed URLs or credential details. */
export class UploadValidationError extends Error{}
export function uploadFailureMessage(error:unknown,fallback:string){
  return error instanceof UploadValidationError?error.message:fallback;
}
