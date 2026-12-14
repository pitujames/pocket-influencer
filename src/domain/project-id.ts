import {z} from "zod";
const projectIdSchema=z.string().uuid();
export function isProjectId(value:unknown):value is string{return projectIdSchema.safeParse(value).success;}
