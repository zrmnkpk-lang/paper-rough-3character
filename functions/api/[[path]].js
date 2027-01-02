// Cloudflare Pages' Git deployment; D1 binding GUEST_DB is configured in the project.
import {guestAPI} from '../../cloud/guest-worker.mjs';
export async function onRequest({request,env}){return guestAPI(request,env)}
