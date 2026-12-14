export const UNAVAILABLE_COMMENT_TEXT = "[The platform returned this comment without text. Review the original comment before replying.]";
export function readableComment(body:string) { return Boolean(body.trim()) && body!==UNAVAILABLE_COMMENT_TEXT; }
