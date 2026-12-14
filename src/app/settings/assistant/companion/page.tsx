import {currentUser} from "@/lib/current-user";
import {CompanionSetup} from "@/components/CompanionSetup";
import {COMPANION_PACKAGE_VERSION} from "@/companion/package";
export default async function CompanionPage(){return <CompanionSetup signedIn={Boolean(await currentUser())} version={COMPANION_PACKAGE_VERSION}/>;}
