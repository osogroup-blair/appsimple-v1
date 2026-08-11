import { SharedPortalHeader } from "@appsimple/shared-features";
import { APP_ID } from "../../../config/env";

export function PortalHeader() {
  return <SharedPortalHeader appId={APP_ID} appNameFallback="Simple App" adminPath="/admin" />;
}
